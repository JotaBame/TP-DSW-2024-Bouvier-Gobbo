// Códigos para compartir comidas y dietas.
// El código lleva adentro todo lo que hace falta para rearmarla (nombre, alimentos y cantidades;
// en una dieta, también sus comidas con sus días y horarios), así que sirve aunque la original se borre.
// Es ese contenido en JSON, comprimido (deflate) y pasado a base64url, con un prefijo que dice qué es:
// "C1." para una comida y "D1." para una dieta (el 1 es la versión del formato).
import { deflateRawSync, inflateRawSync } from 'node:zlib';
import { z } from 'zod';
import { DiaSemana } from '../modules/dieta/comida-dieta.entity.js';
import { DURACION_MAXIMA_DIAS } from '../modules/dieta/dieta.schemas.js';
import { horaHHMM } from './http/schemas-comunes.js';
import { ErrorHttp } from './http/errores.js';

export const PREFIJO_COMIDA = 'C1.';
export const PREFIJO_DIETA = 'D1.';
/** Largo máximo de un código que se acepta al importar. */
export const LARGO_MAXIMO_CODIGO = 20000;
/** Tope de lo que puede ocupar un código ya descomprimido (frena códigos armados para colgar el servidor). */
const BYTES_MAXIMOS_DESCOMPRIMIDO = 200_000;

/** Una comida dentro del código: n = nombre, d = descripción, a = [id del alimento, cantidadAlimento]. */
const comidaEnCodigo = z.object({
  n: z.string().trim().min(1).max(100),
  d: z.string().max(2000),
  a: z
    .array(z.tuple([z.number().int().positive(), z.number().positive().max(100000)]))
    .min(1)
    .max(200),
});
export type ComidaEnCodigo = z.infer<typeof comidaEnCodigo>;

/**
 * Una dieta dentro del código: o = objetivoDieta, p = pesoObjetivo, du = duracionEnDias,
 * c = sus comidas, s = su semana: [posición de la comida en c, diaSemana, horario].
 */
const dietaEnCodigo = z
  .object({
    o: z.string().max(200),
    p: z.number().positive().max(500),
    du: z.number().int().min(1).max(DURACION_MAXIMA_DIAS).nullable(),
    c: z.array(comidaEnCodigo).min(1).max(100),
    s: z
      .array(z.tuple([z.number().int().min(0), z.enum(DiaSemana), horaHHMM]))
      .min(1)
      .max(700),
  })
  .refine((d) => d.s.every(([i]) => i < d.c.length));
export type DietaEnCodigo = z.infer<typeof dietaEnCodigo>;

function armar(prefijo: string, contenido: unknown): string {
  return prefijo + deflateRawSync(Buffer.from(JSON.stringify(contenido), 'utf8')).toString('base64url');
}

function leer<T>(codigo: string, prefijo: string, esquema: z.ZodType<T>, que: string): T {
  const invalido = new ErrorHttp(400, `Ese código no es de ${que} o está incompleto. Copialo de nuevo, entero.`);
  if (!codigo.startsWith(prefijo)) throw invalido;
  try {
    const json = inflateRawSync(Buffer.from(codigo.slice(prefijo.length), 'base64url'), { maxOutputLength: BYTES_MAXIMOS_DESCOMPRIMIDO });
    const leido = esquema.safeParse(JSON.parse(json.toString('utf8')));
    if (!leido.success) throw invalido;
    return leido.data;
  } catch {
    throw invalido;
  }
}

/** Lo mínimo de una comida para armar su código. Necesita alimentos cargado. */
interface ComidaParaCodigo {
  nombre: string;
  descripcion: string;
  alimentos: { getItems(): { alimento: { id: number }; cantidadAlimento: number }[] };
}

const contenidoComida = (c: ComidaParaCodigo): ComidaEnCodigo => ({
  n: c.nombre,
  d: c.descripcion,
  a: c.alimentos.getItems().map((ac) => [ac.alimento.id, ac.cantidadAlimento]),
});

export const codigoDeComida = (c: ComidaParaCodigo) => armar(PREFIJO_COMIDA, contenidoComida(c));
export const leerCodigoDeComida = (codigo: string) => leer(codigo, PREFIJO_COMIDA, comidaEnCodigo, 'una comida');

/** Lo mínimo de una dieta para armar su código. Necesita comidas.comida.alimentos cargado. */
interface DietaParaCodigo {
  objetivoDieta: string;
  pesoObjetivo: number;
  duracionEnDias?: number | null;
  comidas: { getItems(): { comida: ComidaParaCodigo & { id: number }; diaSemana: DiaSemana; horario: string }[] };
}

export function codigoDeDieta(d: DietaParaCodigo): string {
  const posiciones = new Map<number, number>();
  const comidas: ComidaEnCodigo[] = [];
  const semana: DietaEnCodigo['s'] = [];
  for (const cd of d.comidas.getItems()) {
    if (!posiciones.has(cd.comida.id)) {
      posiciones.set(cd.comida.id, comidas.length);
      comidas.push(contenidoComida(cd.comida));
    }
    semana.push([posiciones.get(cd.comida.id)!, cd.diaSemana, cd.horario]);
  }
  return armar(PREFIJO_DIETA, { o: d.objetivoDieta, p: d.pesoObjetivo, du: d.duracionEnDias ?? null, c: comidas, s: semana });
}

export const leerCodigoDeDieta = (codigo: string) => leer(codigo, PREFIJO_DIETA, dietaEnCodigo, 'una dieta');
