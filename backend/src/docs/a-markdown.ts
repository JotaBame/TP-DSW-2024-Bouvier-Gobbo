// Pasa el documento OpenAPI a Markdown, para leer la documentación en GitHub sin levantar nada (docs/api.md).
import { DESCRIPCIONES } from './descripciones.js';
import type { DocumentoOpenApi } from './documento.js';

/** Lo que se usa de un schema de OpenAPI (es JSON Schema). */
interface Esquema {
  $ref?: string;
  type?: string;
  format?: string;
  description?: string;
  enum?: unknown[];
  const?: unknown;
  anyOf?: Esquema[];
  items?: Esquema;
  properties?: Record<string, Esquema>;
  required?: string[];
  minimum?: number;
  exclusiveMinimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
}

interface Operacion {
  tags: string[];
  summary: string;
  description: string;
  parameters?: { in: string; name: string; schema: Esquema }[];
  requestBody?: { content: { 'application/json': { schema: Esquema; example?: unknown } } };
  responses: Record<string, { description: string; content?: { 'application/json': { schema: Esquema } } }>;
}

const AVISO = '<!-- Generado con "pnpm --filter backend docs:generate". No lo edites a mano: los textos están en backend/src. -->';

/** Un | adentro de una celda cortaría la tabla. */
const celda = (texto: string) => texto.replaceAll('|', '\\|').replaceAll('\n', ' ');
const fila = (...celdas: string[]) => `| ${celdas.map(celda).join(' | ')} |`;
const tabla = (titulos: string[], filas: string[][]) => [fila(...titulos), `|${titulos.map(() => ':-|').join('')}`, ...filas.map((f) => fila(...f))].join('\n');

/** El ancla que GitHub le pone a un título. */
const ancla = (titulo: string) => `#${titulo.toLowerCase().replace(/[^\p{L}\p{N}\s_-]/gu, '').replaceAll(' ', '-')}`;
const link = (titulo: string) => `[${titulo}](${ancla(titulo)})`;

const TIPOS: Record<string, string> = { string: 'texto', number: 'número', integer: 'entero', boolean: 'true o false', object: 'objeto', null: 'null' };
const FORMATOS: Record<string, string> = { date: 'fecha AAAA-MM-DD', 'date-time': 'fecha y hora', email: 'email' };

/** El tipo de un campo en palabras: "texto", "lista de Comida", "`macro` o `micro`"... */
function tipoDe(e: Esquema): string {
  if (e.$ref) return link(e.$ref.split('/').at(-1)!);
  if (e.enum) return e.enum.map((v) => `\`${String(v)}\``).join(', ');
  if (e.const !== undefined) return `\`${String(e.const)}\``;
  if (e.anyOf) return e.anyOf.map(tipoDe).join(' o ');
  if (e.type === 'array') return e.items ? `lista de ${tipoDe(e.items)}` : 'lista';
  return FORMATOS[e.format ?? ''] ?? TIPOS[e.type ?? ''] ?? '';
}

/** Los límites de un campo en palabras. Los que tienen varias opciones muestran los de cada una. */
function limitesDe(e: Esquema): string[] {
  return [
    e.minimum !== undefined && `desde ${e.minimum}`,
    e.exclusiveMinimum !== undefined && `mayor a ${e.exclusiveMinimum}`,
    e.maximum !== undefined && `hasta ${e.maximum}`,
    e.minLength !== undefined && e.minLength > 1 && `mínimo ${e.minLength} caracteres`,
    e.maxLength !== undefined && `hasta ${e.maxLength} caracteres`,
    e.minItems !== undefined && `al menos ${e.minItems}`,
    ...(e.anyOf ?? []).flatMap(limitesDe),
  ].filter((limite) => limite !== false);
}

/** Una fila por campo. Los campos de un objeto adentro de otro van como "comidas[].horario". */
function filasDeCampos(e: Esquema, conObligatorio: boolean, antes = ''): string[][] {
  return Object.entries(e.properties ?? {}).flatMap(([nombre, campo]) => {
    const adentro = campo.items ?? campo.anyOf?.find((opcion) => opcion.properties) ?? campo;
    const camino = `${antes}${nombre}`;
    const notas = [campo.description, limitesDe(campo).join(', ')].filter(Boolean).join(' ');
    const obligatorio = e.required?.includes(nombre) ? 'sí' : 'no';
    return [
      [`\`${camino}\``, tipoDe(campo), ...(conObligatorio ? [obligatorio] : []), notas],
      ...filasDeCampos(adentro, conObligatorio, `${camino}${campo.items ? '[]' : ''}.`),
    ];
  });
}

const ordenarPorCodigo = <T>(respuestas: Record<string, T>) => Object.entries(respuestas).sort(([a], [b]) => Number(a) - Number(b));

/** Qué trae "datos" en una respuesta que salió bien. */
function queDevuelve(esquema: Esquema | undefined): string {
  if (!esquema) return '';
  const { datos, mensaje } = esquema.properties ?? {};
  const campos = datos?.properties && `objeto con ${Object.keys(datos.properties).map((c) => `\`${c}\``).join(' y ')}`;
  return `\`datos\`: ${datos ? (campos ?? tipoDe(datos)) : ''}${mensaje ? ', y un `mensaje` para el usuario' : ''}.`;
}

function seccionDeRuta(titulo: string, op: Operacion): string {
  const query = (op.parameters ?? []).filter((p) => p.in === 'query');
  const cuerpo = op.requestBody?.content['application/json'];
  return [
    `### ${titulo}`,
    op.summary,
    op.description,
    query.length > 0 && `En la URL, opcionales:\n\n${tabla(['Parámetro', 'Tipo'], query.map((p) => [`\`${p.name}\``, tipoDe(p.schema)]))}`,
    cuerpo && `Cuerpo:\n\n${tabla(['Campo', 'Tipo', 'Obligatorio', 'Notas'], filasDeCampos(cuerpo.schema, true))}`,
    cuerpo && `Ejemplo:\n\n\`\`\`json\n${JSON.stringify(cuerpo.example, null, 2)}\n\`\`\``,
    tabla(
      ['Código', 'Respuesta'],
      ordenarPorCodigo(op.responses).map(([codigo, r]) => [
        codigo,
        Number(codigo) < 300 ? [r.description, queDevuelve(r.content?.['application/json'].schema)].filter(Boolean).join(' ') : r.description,
      ]),
    ),
  ]
    .filter(Boolean)
    .join('\n\n');
}

export function aMarkdown(documento: DocumentoOpenApi): string {
  const operaciones = Object.entries(documento.paths ?? {}).flatMap(([camino, metodos]) =>
    Object.entries(metodos as Record<string, Operacion>).map(([metodo, op]) => ({ titulo: `${metodo.toUpperCase()} ${camino}`, op })),
  );
  const acceso = (op: Operacion) => (/🔒|🛡️/u.exec(op.description)?.[0] ?? '');

  const grupos = Object.values(DESCRIPCIONES).map(({ grupo, descripcion }) => {
    const propias = operaciones.filter(({ op }) => op.tags.includes(grupo));
    return [
      `## ${grupo}`,
      descripcion,
      tabla(['Ruta', '', 'Qué hace'], propias.map(({ titulo, op }) => [link(titulo), acceso(op), op.summary])),
      ...propias.map(({ titulo, op }) => seccionDeRuta(titulo, op)),
    ].join('\n\n');
  });

  const modelos = Object.entries((documento.components?.schemas ?? {}) as Record<string, Esquema>)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([nombre, e]) => [`### ${nombre}`, e.description, tabla(['Campo', 'Tipo', 'Notas'], filasDeCampos(e, false))].filter(Boolean).join('\n\n'));

  return `${[
    AVISO,
    `# ${documento.info.title}`,
    'Para probar las rutas, levantá el backend y abrí http://localhost:3000/api/docs. El documento OpenAPI está en http://localhost:3000/api/openapi.json.',
    documento.info.description,
    'Las rutas con 🔒 piden iniciar sesión, y las que tienen 🛡️ además piden ser admin.',
    `Grupos: ${Object.values(DESCRIPCIONES).map(({ grupo }) => link(grupo)).join(', ')} y ${link('Qué devuelve')}.`,
    ...grupos,
    '## Qué devuelve',
    'Los objetos que vienen en `datos`, y el que llega cuando hay un error.',
    ...modelos,
  ].join('\n\n')}\n`;
}
