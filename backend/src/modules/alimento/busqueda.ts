// Búsqueda de alimentos por partes de palabra, para el buscador de "armar comida" y el listado de alimentos.
// Cada palabra buscada tiene que aparecer (entera o en parte, sin importar tildes ni mayúsculas) en el nombre
// del tipo o en "tipo + variedad". Primero van los tipos cuyo nombre coincide y después los que aparecen por
// una variedad. Los resultados se devuelven por páginas.
import type { EntityManager } from '@mikro-orm/mysql';

/** Cuántos resultados trae cada página. */
export const POR_PAGINA = 20;
/** Para no listar miles de alimentos: hay que buscar al menos esta cantidad de letras, o elegir un tipo. */
export const LETRAS_MINIMAS_BUSQUEDA = 2;

/** Filtros que comparten las búsquedas de tipos y de alimentos. */
export interface FiltroBusqueda {
  /** Las palabras buscadas, ya separadas. Vacío = sin texto. */
  palabras: string[];
  /** true = solo tipos y variedades activos. */
  soloActivos: boolean;
  vegano?: boolean;
  vegetariano?: boolean;
  tipoAlimento?: number;
}

/** Sin tildes y en minúscula, para comparar en JavaScript como compara MySQL. */
export const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase();

/** Las palabras de lo que escribió el usuario, normalizadas. */
export const palabrasDe = (texto = '') => normalizar(texto).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

/** Escapa % y _ para que se busquen como texto y no como comodines de LIKE. */
const comoTexto = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

/**
 * Qué tan bien coincide un texto con las palabras buscadas (menos es mejor).
 * 0: es exactamente lo buscado. 1: empieza con lo buscado. 2: cada palabra empieza una palabra del texto, en orden.
 * 3: cada palabra empieza una palabra del texto, en cualquier orden. 4: alguna palabra aparece solo en el medio.
 * Se suma 1 por cada palabra que no está en el texto (la encontró en el nombre del tipo).
 */
export function puntaje(texto: string, palabras: string[]) {
  const t = palabrasDe(texto);
  const junto = t.join(' ');
  const buscado = palabras.join(' ');
  const presentes = palabras.filter((p) => junto.includes(p));
  const faltantes = palabras.length - presentes.length;
  if (!presentes.length) return 5 + faltantes;
  if (!faltantes && junto === buscado) return 0;
  if (!faltantes && junto.startsWith(buscado)) return 1;
  const inicios = presentes.map((p) => t.findIndex((palabra) => palabra.startsWith(p)));
  if (inicios.every((i) => i >= 0)) return (inicios.every((i, n) => n === 0 || i > inicios[n - 1]) ? 2 : 3) + faltantes;
  return 4 + faltantes;
}

/** Condiciones SQL comunes (tipo "t", alimento "a"), con sus parámetros. */
function condiciones(filtro: FiltroBusqueda, conAlimento: boolean) {
  const sql: string[] = [];
  const params: unknown[] = [];
  if (filtro.soloActivos) sql.push(conAlimento ? 't.activo = 1 and a.activo = 1' : 't.activo = 1');
  if (filtro.vegano) sql.push('t.es_vegano = 1');
  if (filtro.vegetariano) sql.push('t.es_vegetariano = 1');
  if (filtro.tipoAlimento) {
    sql.push('t.id = ?');
    params.push(filtro.tipoAlimento);
  }
  return { sql, params };
}

/** Agrega "cada palabra aparece en <columna>". */
function conPalabras(columna: string, palabras: string[], sql: string[], params: unknown[]) {
  for (const p of palabras) {
    sql.push(`${columna} like ?`);
    params.push(comoTexto(p));
  }
}

const donde = (sql: string[]) => (sql.length ? `where ${sql.join(' and ')}` : '');

interface FilaVariedad {
  tipoId: number;
  tipoNombre: string;
  id: number;
  variedad: string;
  kcalPor100g: number;
}

/** Variedades que coinciden con la búsqueda (todas las palabras en "tipo + variedad"). */
async function variedadesQueCoinciden(em: EntityManager, filtro: FiltroBusqueda): Promise<FilaVariedad[]> {
  const { sql, params } = condiciones(filtro, true);
  conPalabras("concat(t.nombre, ' ', a.variedad)", filtro.palabras, sql, params);
  return em.getConnection().execute<FilaVariedad[]>(
    `select t.id as tipoId, t.nombre as tipoNombre, a.id, a.variedad, a.kcal_por100g as kcalPor100g
     from alimento a join tipo_alimento t on t.id = a.tipo_alimento_id ${donde(sql)}`,
    params,
  );
}

const porNombre = (x: string, y: string) => x.localeCompare(y, 'es', { sensitivity: 'base' });

/** Orden del buscador de tipos: por lo que mejor coincide (sin `orden`) o por nombre. */
export type OrdenTipos = 'asc' | 'desc';

export interface TipoEncontrado {
  id: number;
  /** Solo si el tipo apareció por una de sus variedades: la que mejor coincide. */
  coincidencia?: { id: number; variedad: string };
  /** Cuántas de sus variedades coinciden con la búsqueda, y sus kcal cada 100 g más baja y más alta (null si no tiene). */
  cantidadVariedades: number;
  kcalMinima: number | null;
  kcalMaxima: number | null;
}

/**
 * Tipos de alimento que coinciden, ya ordenados: primero los de nombre que coincide y después los que
 * aparecen por una variedad. Dentro de cada grupo, del que mejor coincide al que peor, o por nombre si
 * viene `orden`. Con `sinVariedades` false no trae los tipos que no tienen ninguna variedad activa.
 */
export async function buscarTipos(
  em: EntityManager,
  filtro: FiltroBusqueda,
  sinVariedades: boolean,
  orden?: OrdenTipos,
): Promise<TipoEncontrado[]> {
  const { sql, params } = condiciones(filtro, false);
  conPalabras('t.nombre', filtro.palabras, sql, params);
  if (!sinVariedades) sql.push('exists (select 1 from alimento a where a.tipo_alimento_id = t.id and a.activo = 1)');
  const porTipo = await em
    .getConnection()
    .execute<{ id: number; nombre: string }[]>(`select t.id, t.nombre from tipo_alimento t ${donde(sql)}`, params);
  const yaEstan = new Set(porTipo.map((t) => t.id));

  // Las variedades que coinciden, por tipo: cuántas son, sus kcal, y la que mejor coincide si el tipo salió por ella.
  const variedades = new Map<number, { tipoNombre: string; cantidad: number; min: number; max: number; mejor?: FilaVariedad & { puntos: number } }>();
  for (const v of await variedadesQueCoinciden(em, filtro)) {
    const kcal = Number(v.kcalPor100g);
    const datos = variedades.get(v.tipoId) ?? { tipoNombre: v.tipoNombre, cantidad: 0, min: kcal, max: kcal };
    datos.cantidad++;
    datos.min = Math.min(datos.min, kcal);
    datos.max = Math.max(datos.max, kcal);
    if (!yaEstan.has(v.tipoId)) {
      const puntos = puntaje(v.variedad, filtro.palabras);
      const actual = datos.mejor;
      if (!actual || (puntos - actual.puntos || v.variedad.length - actual.variedad.length || porNombre(v.variedad, actual.variedad)) < 0) {
        datos.mejor = { ...v, puntos };
      }
    }
    variedades.set(v.tipoId, datos);
  }
  const resumen = (id: number) => {
    const v = variedades.get(id);
    return { cantidadVariedades: v?.cantidad ?? 0, kcalMinima: v?.min ?? null, kcalMaxima: v?.max ?? null };
  };
  const porNombreSegun = (x: string, y: string) => (orden === 'desc' ? porNombre(y, x) : porNombre(x, y));

  const porNombreDeTipo = porTipo
    .map((t) => ({ ...t, puntos: puntaje(t.nombre, filtro.palabras) }))
    .sort((x, y) =>
      orden || !filtro.palabras.length
        ? porNombreSegun(x.nombre, y.nombre)
        : x.puntos - y.puntos || x.nombre.length - y.nombre.length || porNombre(x.nombre, y.nombre),
    )
    .map(({ id }) => ({ id, ...resumen(id) }));
  if (!filtro.palabras.length) return porNombreDeTipo;

  const porVariedad = [...variedades.entries()]
    .filter(([id]) => !yaEstan.has(id))
    .map(([id, v]) => ({ id, tipoNombre: v.tipoNombre, mejor: v.mejor! }))
    .sort((x, y) =>
      orden
        ? porNombreSegun(x.tipoNombre, y.tipoNombre)
        : x.mejor.puntos - y.mejor.puntos || x.mejor.variedad.length - y.mejor.variedad.length || porNombre(x.tipoNombre, y.tipoNombre),
    )
    .map(({ id, mejor }) => ({ id, coincidencia: { id: mejor.id, variedad: mejor.variedad }, ...resumen(id) }));
  return [...porNombreDeTipo, ...porVariedad];
}

/**
 * Ids de los alimentos que coinciden, ya ordenados: primero los de tipo cuyo nombre coincide (por tipo y variedad),
 * después los que coinciden por la variedad, del que mejor coincide al que peor.
 */
export async function buscarAlimentos(em: EntityManager, filtro: FiltroBusqueda): Promise<number[]> {
  const filas = await variedadesQueCoinciden(em, filtro);
  if (!filtro.palabras.length) {
    return filas.sort((x, y) => porNombre(x.tipoNombre, y.tipoNombre) || porNombre(x.variedad, y.variedad)).map((f) => f.id);
  }
  const puntuadas = filas.map((f) => {
    const porTipo = filtro.palabras.every((p) => normalizar(f.tipoNombre).includes(p));
    return { ...f, grupo: porTipo ? 0 : 1, puntos: porTipo ? puntaje(f.tipoNombre, filtro.palabras) : puntaje(f.variedad, filtro.palabras) };
  });
  puntuadas.sort(
    (x, y) =>
      x.grupo - y.grupo ||
      x.puntos - y.puntos ||
      (x.grupo === 0 ? porNombre(x.tipoNombre, y.tipoNombre) : x.variedad.length - y.variedad.length) ||
      porNombre(x.tipoNombre, y.tipoNombre) ||
      porNombre(x.variedad, y.variedad),
  );
  return puntuadas.map((f) => f.id);
}

/** Corta una lista ya ordenada en la página pedida (empieza en 1). */
export function pagina<T>(lista: T[], numero: number) {
  const desde = (numero - 1) * POR_PAGINA;
  return { items: lista.slice(desde, desde + POR_PAGINA), hayMas: lista.length > desde + POR_PAGINA };
}
