// Cálculos de calorías. Son funciones puras (no tocan la base), así se pueden testear solas.
// Pendiente: /caloriasDiarias del usuario, hasta elegir una ecuación precisa.
import { CANTIDAD_BASE, type UnidadAlimento } from '../alimento/alimento.entity.js';

/** Cantidad de decimales con la que se devuelven las calorías: enteras, sin decimales. */
const DECIMALES = 0;

export function redondear(valor: number, decimales = DECIMALES): number {
  const factor = 10 ** decimales;
  return Math.round(valor * factor) / factor;
}

interface AlimentoConKcal {
  unidadMedida: UnidadAlimento;
  kcalCada100g: number;
}

/** /calorias de AlimentoComida: calorías de una cantidad de alimento (en g, ml o unidades). */
export function kcalDeAlimento(alimento: AlimentoConKcal, cantidadUnidad: number): number {
  return (cantidadUnidad / CANTIDAD_BASE[alimento.unidadMedida]) * alimento.kcalCada100g;
}

/** Calorías totales de una comida: la suma de cada alimento por su cantidad. */
export function kcalDeComida(items: { alimento: AlimentoConKcal; cantidadUnidad: number }[]): number {
  return items.reduce((total, item) => total + kcalDeAlimento(item.alimento, item.cantidadUnidad), 0);
}

/** Porcentaje de "parte" sobre "total", redondeado. 0 si el total es 0. */
export function porcentaje(parte: number, total: number): number {
  return total > 0 ? Math.round((parte / total) * 100) : 0;
}
