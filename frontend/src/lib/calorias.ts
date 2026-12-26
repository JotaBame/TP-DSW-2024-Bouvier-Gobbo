// Las mismas cuentas que el backend (backend/src/modules/calorias/calorias.ts), para mostrar
// las calorías mientras el usuario escribe. Lo que se guarda lo calcula siempre el backend.
import type { UnidadAlimento } from '../models';

/** kcalPor100g y cantidadPor100g se refieren a 100 g (o 100 ml). */
const BASE_GRAMOS = 100;

/** Cuántas unidades de un alimento "por unidad" puede llevar una comida (igual que en el backend). */
export const UNIDADES_MAXIMAS_POR_COMIDA = 100;

interface ConPorcion {
  unidadMedida: UnidadAlimento;
  porcionReferencia: number;
}

/** Gramos (o ml) de una cantidad: los que se miden por unidad se pasan con lo que pesa una unidad. */
export function gramosDe(alimento: ConPorcion, cantidadAlimento: number): number {
  return alimento.unidadMedida === 'unidad' ? cantidadAlimento * alimento.porcionReferencia : cantidadAlimento;
}

/** Calorías de una cantidad (en g, ml o unidades) de un alimento. */
export function kcalDe(alimento: ConPorcion & { kcalPor100g: number }, cantidadAlimento: number): number {
  return (gramosDe(alimento, cantidadAlimento) / BASE_GRAMOS) * alimento.kcalPor100g;
}

/** La cantidad que se propone al agregar un alimento a una comida: 1 unidad o su porción de referencia. */
export function cantidadInicial(alimento: ConPorcion): number {
  return alimento.unidadMedida === 'unidad' ? 1 : alimento.porcionReferencia;
}
