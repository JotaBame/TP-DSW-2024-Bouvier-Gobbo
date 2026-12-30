// Cálculos de calorías y nutrientes. Son funciones puras (no tocan la base), así se pueden testear solas.
import { UnidadAlimento } from '../tipo-alimento/tipo-alimento.entity.js';
import { NivelActividad, Sexo } from '../usuario/usuario.entity.js';

/** Cantidad de decimales con la que se devuelven las calorías: enteras, sin decimales. */
const DECIMALES = 0;

/** kcalPor100g y cantidadPor100g se refieren a 100 g (o 100 ml). */
const BASE_GRAMOS = 100;

export function redondear(valor: number, decimales = DECIMALES): number {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
}

/** Porcentaje de "parte" sobre "total", redondeado. 0 si el total es 0. */
export function porcentaje(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}

// ---------- Alimentos y comidas ----------

interface TipoConPorcion {
  unidadMedida: UnidadAlimento;
  porcionReferencia: number;
}

interface AlimentoConKcal {
  kcalPor100g: number;
  tipoAlimento: TipoConPorcion;
}

/**
 * Gramos (o ml) que representa una cantidad del alimento.
 * Los que se miden por unidad se pasan a gramos con porcionReferencia (lo que pesa una unidad).
 */
export function gramosDe(tipo: TipoConPorcion, cantidadAlimento: number): number {
  return tipo.unidadMedida === UnidadAlimento.UNIDAD ? cantidadAlimento * tipo.porcionReferencia : cantidadAlimento;
}

/** Calorías de una cantidad de alimento (en g, ml o unidades, según su TipoAlimento). */
export function kcalDeAlimento(alimento: AlimentoConKcal, cantidadAlimento: number): number {
  return (gramosDe(alimento.tipoAlimento, cantidadAlimento) / BASE_GRAMOS) * alimento.kcalPor100g;
}

/** Cantidad de un nutriente en una cantidad de alimento. */
export function nutrienteDeAlimento(cantidadPor100g: number, alimento: AlimentoConKcal, cantidadAlimento: number): number {
  return (gramosDe(alimento.tipoAlimento, cantidadAlimento) / BASE_GRAMOS) * cantidadPor100g;
}

/** /kcalPorPorcion de un Alimento: las calorías de una porción de referencia. */
export function kcalPorPorcion(alimento: AlimentoConKcal): number {
  return (alimento.tipoAlimento.porcionReferencia / BASE_GRAMOS) * alimento.kcalPor100g;
}

/** /cantidadPorPorcion de nutriente_alimento: la cantidad del nutriente en una porción de referencia. */
export function cantidadPorPorcion(cantidadPor100g: number, tipo: TipoConPorcion): number {
  return (tipo.porcionReferencia / BASE_GRAMOS) * cantidadPor100g;
}

/** Calorías totales de una comida: la suma de cada alimento por su cantidad. */
export function kcalDeComida(items: { alimento: AlimentoConKcal; cantidadAlimento: number }[]): number {
  return items.reduce((total, item) => total + kcalDeAlimento(item.alimento, item.cantidadAlimento), 0);
}

/**
 * Cuánto de un nutriente tiene una comida cada 100 g de comida: lo que suma ese nutriente sobre lo que pesa la comida.
 * cantidadPor100g es la del alimento (0 si no lo tiene cargado). Los alimentos por unidad pasan a gramos con
 * porcionReferencia, y los que van en ml cuentan 1 ml como 1 g, igual que kcalPor100g y cantidadPor100g.
 * Da 0 si la comida no pesa nada.
 */
export function nutrienteCada100gDeComida(items: { alimento: AlimentoConKcal; cantidadAlimento: number; cantidadPor100g: number }[]): number {
  const gramos = items.reduce((total, item) => total + gramosDe(item.alimento.tipoAlimento, item.cantidadAlimento), 0);
  const nutriente = items.reduce((total, item) => total + nutrienteDeAlimento(item.cantidadPor100g, item.alimento, item.cantidadAlimento), 0);
  return gramos > 0 ? (nutriente / gramos) * BASE_GRAMOS : 0;
}

// ---------- /kcalDiarias de la Dieta ----------
//
// Gasto diario con la ecuación de Mifflin-St Jeor:
//   Mifflin MD, St Jeor ST, Hill LA, Scott BJ, Daugherty SA, Koh YO.
//   "A new predictive equation for resting energy expenditure in healthy individuals".
//   The American Journal of Clinical Nutrition, 1990; 51(2): 241-247.
// Calcula el gasto en reposo y se multiplica por un factor según la actividad.
// Después se suma o se resta un ajuste fijo según el objetivo de peso.

/** Factor de actividad por el que se multiplica el gasto en reposo. */
export const FACTOR_ACTIVIDAD: Record<NivelActividad, number> = {
  [NivelActividad.BAJO]: 1.2,
  [NivelActividad.MEDIO]: 1.55,
  [NivelActividad.ALTO]: 1.725,
};

/** Kcal que se restan (para bajar de peso) o se suman (para subir) por día. */
export const AJUSTE_OBJETIVO_KCAL = 500;

/** Margen fuera del cual se avisa que las comidas de un día no alcanzan o se pasan de las kcalDiarias. */
export const MARGEN_AVISO = 0.02;

/** Años cumplidos a una fecha. Las fechas son AAAA-MM-DD. */
export function edadEn(fechaNacimiento: string, hoy: string): number {
  const [an, mn, dn] = fechaNacimiento.split('-').map(Number);
  const [ah, mh, dh] = hoy.split('-').map(Number);
  const yaCumplio = mh > mn || (mh === mn && dh >= dn);
  return ah - an - (yaCumplio ? 0 : 1);
}

export interface DatosParaKcal {
  sexo: Sexo;
  nivelActividad: NivelActividad;
  /** cm */
  altura: number;
  fechaNacimiento: string;
}

/** Gasto en reposo (Mifflin-St Jeor): 10·peso + 6,25·altura − 5·edad, + 5 en hombres o − 161 en mujeres. */
export function gastoEnReposo(datos: DatosParaKcal, peso: number, hoy: string): number {
  const base = 10 * peso + 6.25 * datos.altura - 5 * edadEn(datos.fechaNacimiento, hoy);
  return datos.sexo === Sexo.MASCULINO ? base + 5 : base - 161;
}

/**
 * /kcalDiarias: gasto en reposo × factor de actividad, menos 500 si el objetivo es bajar de peso,
 * más 500 si es subir, igual si ya está en su peso objetivo. Entero.
 * "peso" es el último del historial del usuario.
 */
export function kcalDiarias(datos: DatosParaKcal, peso: number, pesoObjetivo: number, hoy: string): number {
  const mantenimiento = gastoEnReposo(datos, peso, hoy) * FACTOR_ACTIVIDAD[datos.nivelActividad];
  const ajuste = Math.sign(pesoObjetivo - peso) * AJUSTE_OBJETIVO_KCAL;
  return Math.round(mantenimiento + ajuste);
}

/** Qué tan lejos están las kcal de un día de las kcalDiarias, y si pasa el margen del 2%. */
export function compararConKcalDiarias(caloriasDelDia: number, kcalDiariasObjetivo: number) {
  const diferencia = caloriasDelDia - kcalDiariasObjetivo;
  const proporcion = kcalDiariasObjetivo > 0 ? diferencia / kcalDiariasObjetivo : 0;
  return {
    diferencia: Math.round(diferencia),
    porcentajeDiferencia: Math.round(proporcion * 100),
    fueraDeMargen: Math.abs(proporcion) > MARGEN_AVISO,
  };
}
