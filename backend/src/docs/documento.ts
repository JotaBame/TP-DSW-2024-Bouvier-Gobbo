// Arma el documento OpenAPI (el formato estándar para describir una API) juntando:
//  - lo que se lee del código: caminos, qué recibe cada ruta y quién la puede usar (leer-rutas.ts)
//  - lo que se escribe a mano: qué hace y qué devuelve cada una (los *.docs.ts de cada módulo)
// De este documento salen la página /api/docs y el archivo docs/api.md.
import { createDocument, type CreateDocumentOptions, type ZodOpenApiOperationObject, type ZodOpenApiPathsObject } from 'zod-openapi';
import { DESCRIPCIONES, INTRODUCCION } from './descripciones.js';
import { leerRutas, type Acceso, type Montaje, type RutaLeida } from './leer-rutas.js';
import { respuestaError, SIN_CUERPO, type DescripcionDeRuta } from './tipos.js';

/** Nombre del esquema de seguridad: el token que da el login. */
const SESION = 'sesion';

const TEXTO_DE_ACCESO: Record<Acceso, string> = {
  publica: 'Sin cuenta.',
  opcional: 'Sin cuenta. Si llega un token, se tiene en cuenta.',
  cuenta: '🔒 Pide iniciar sesión.',
  admin: '🛡️ Pide iniciar sesión con un usuario admin.',
};

const SEGURIDAD: Record<Acceso, Record<string, string[]>[]> = {
  publica: [],
  opcional: [{}, { [SESION]: [] }],
  cuenta: [{ [SESION]: [] }],
  admin: [{ [SESION]: [] }],
};

const TEXTO_SI_SALE_BIEN = { 200: 'Salió bien.', 201: 'Se creó.', 204: 'Salió bien. No devuelve nada.' } as const;

/** Los errores que se deducen del código de la ruta, más los propios que tenga escritos. */
export function erroresDe(ruta: RutaLeida, propios: DescripcionDeRuta['errores'] = {}): [codigo: number, texto: string][] {
  const { schemas, acceso, camino } = ruta;
  const pideCuenta = acceso === 'cuenta' || acceso === 'admin';
  const deducidos: Record<number, string | false> = {
    400: Boolean(schemas.body || schemas.params || schemas.query) && 'Datos inválidos: los detalles dicen qué campo.',
    401: pideCuenta && 'Falta el token, no es válido o venció.',
    403: acceso === 'admin' && 'Hace falta ser admin.',
    404: camino.includes('{') && (acceso === 'cuenta' ? 'No existe, o no es tuyo.' : 'No existe.'),
    409: aceptaConfirmar(ruta) && 'Cambia días ya consumidos: hay que repetir el pedido con `?confirmar=true`.',
  };
  return [400, 401, 403, 404, 409].flatMap((codigo): [number, string][] => {
    const propio = propios[codigo as keyof typeof propios];
    const texto = [propio, deducidos[codigo]].filter(Boolean).join(' ');
    return texto ? [[codigo, texto]] : [];
  });
}

function aceptaConfirmar({ schemas }: RutaLeida): boolean {
  const query = schemas.query;
  return query !== undefined && 'shape' in query && 'confirmar' in (query.shape as object);
}

function operacion(ruta: RutaLeida, grupo: string, descripcion: DescripcionDeRuta | undefined): ZodOpenApiOperationObject {
  const { schemas, acceso } = ruta;
  const { resumen = 'Sin describir.', detalle, ejemplo, respuestas = {}, errores } = descripcion ?? {};
  const json = (schema: NonNullable<RutaLeida['schemas']['body']>) => ({ 'application/json': { schema } });

  return {
    tags: [grupo],
    summary: resumen,
    description: [TEXTO_DE_ACCESO[acceso], detalle].filter(Boolean).join('\n\n'),
    security: SEGURIDAD[acceso],
    requestParams: {
      ...(schemas.params && { path: schemas.params as never }),
      ...(schemas.query && { query: schemas.query as never }),
    },
    ...(schemas.body && {
      requestBody: { required: true, content: { 'application/json': { schema: schemas.body, example: ejemplo } } },
    }),
    responses: Object.fromEntries([
      ...Object.entries(respuestas).map(([codigo, schema]) => [
        codigo,
        {
          description: TEXTO_SI_SALE_BIEN[Number(codigo) as keyof typeof TEXTO_SI_SALE_BIEN],
          ...(schema !== SIN_CUERPO && { content: json(schema) }),
        },
      ]),
      ...erroresDe(ruta, errores).map(([codigo, texto]) => [codigo, { description: texto, content: json(respuestaError) }]),
    ]),
  };
}

/** Saca del documento lo que confunde a quien lo lee: detalles internos de zod. */
const simplificar: CreateDocumentOptions['override'] = ({ jsonSchema, zodSchema, io }) => {
  // El entero más grande de JavaScript no es una regla nuestra.
  if (jsonSchema.maximum === Number.MAX_SAFE_INTEGER) delete jsonSchema.maximum;
  // Un email o una fecha se entienden por su formato: la expresión regular sobra.
  if (jsonSchema.format) delete jsonSchema.pattern;
  // z.stringbool(): en la URL se escribe true o false.
  const { def } = zodSchema._zod;
  if (io === 'input' && def.type === 'pipe' && 'out' in def && (def.out as typeof zodSchema)._zod.def.type === 'boolean') {
    jsonSchema.enum = ['true', 'false'];
  }
};

export type DocumentoOpenApi = ReturnType<typeof createDocument>;

export function crearDocumento(montajes: readonly Montaje[]): DocumentoOpenApi {
  const paths: ZodOpenApiPathsObject = {};
  for (const ruta of leerRutas(montajes)) {
    const modulo = DESCRIPCIONES[ruta.prefijo];
    paths[ruta.camino] = {
      ...paths[ruta.camino],
      [ruta.metodo]: operacion(ruta, modulo?.grupo ?? ruta.prefijo, modulo?.rutas[ruta.clave]),
    };
  }

  return createDocument(
    {
      openapi: '3.1.0',
      info: { title: 'API de Bizz Fitness', version: '1.0.0', description: INTRODUCCION },
      tags: Object.values(DESCRIPCIONES).map(({ grupo, descripcion }) => ({ name: grupo, description: descripcion })),
      paths,
      components: {
        securitySchemes: {
          [SESION]: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'El `token` que devuelve `POST /api/auth/login`.' },
        },
      },
    },
    { override: simplificar },
  );
}
