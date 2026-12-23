// Cálculos de calorías. Son funciones puras (no tocan la base), así se pueden testear solas.
import { CANTIDAD_BASE, type UnidadAlimento } from '../alimento/alimento.entity.js';
import { NivelActividad, Sexo } from '../usuario/usuario.entity.js';

/** Multiplicador de actividad física (factores habituales de Harris-Benedict). */
export const FACTOR_ACTIVIDAD: Record<NivelActividad, number> = {
  [NivelActividad.SEDENTARIO]: 1.2,
  [NivelActividad.LIGERO]: 1.375,
  [NivelActividad.MODERADO]: 1.55,
  [NivelActividad.INTENSO]: 1.725,
  [NivelActividad.MUY_INTENSO]: 1.9,
};

/** Cantidad de decimales con la que se devuelven las calorías. */
const DECIMALES = 1;

export function redondear(valor: number, decimales = DECIMALES): number {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
}

interface AlimentoConKcal {
  unidadMedida: UnidadAlimento;
  kcalPorBase: number;
}

/** Calorías de una cantidad de alimento (en g, ml o unidades, según el alimento). */
export function kcalDeAlimento(alimento: AlimentoConKcal, cantidad: number): number {
  return (cantidad / CANTIDAD_BASE[alimento.unidadMedida]) * alimento.kcalPorBase;
}

/** Calorías totales de una comida: la suma de cada alimento por su cantidad. */
export function kcalDeComida(items: { alimento: AlimentoConKcal; cantidad: number }[]): number {
  return items.reduce((total, item) => total + kcalDeAlimento(item.alimento, item.cantidad), 0);
}

/** Edad en años cumplidos en la fecha dada. Las fechas van como AAAA-MM-DD. */
export function edadEn(fechaNacimiento: string, fecha: string): number {
  const [an, mn, dn] = fechaNacimiento.split('-').map(Number);
  const [a, m, d] = fecha.split('-').map(Number);
  const cumplioEsteAnio = m > mn || (m === mn && d >= dn);
  return a - an - (cumplioEsteAnio ? 0 : 1);
}

interface DatosPersona {
  sexo: Sexo;
  peso: number; // kg
  altura: number; // cm
  fechaNacimiento: string;
  nivelActividad: NivelActividad;
}

/**
 * Calorías diarias estimadas para mantener el peso.
 * Fórmula de Mifflin-St Jeor para el gasto en reposo, multiplicada por la actividad.
 */
export function caloriasDiarias(persona: DatosPersona, hoy: string): number {
  const edad = edadEn(persona.fechaNacimiento, hoy);
  const ajustePorSexo = persona.sexo === Sexo.MASCULINO ? 5 : -161;
  const enReposo = 10 * persona.peso + 6.25 * persona.altura - 5 * edad + ajustePorSexo;
  return Math.round(enReposo * FACTOR_ACTIVIDAD[persona.nivelActividad]);
}

/** Porcentaje de "parte" sobre "total", redondeado. 0 si el total es 0. */
export function porcentaje(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}
