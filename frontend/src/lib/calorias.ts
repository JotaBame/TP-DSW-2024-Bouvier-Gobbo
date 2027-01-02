// Las mismas cuentas que el backend (backend/src/modules/calorias/calorias.ts), para mostrar
// las calorías mientras el usuario escribe. Lo que se guarda lo calcula siempre el backend.
import type { NivelActividad, Sexo, UnidadAlimento } from '../models';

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

// ---------- /kcalDiarias de la Dieta (para mostrarlas mientras se arma) ----------
// Mifflin-St Jeor × factor de actividad, ±500 según el peso objetivo. Igual que en el backend.

/** Factor de actividad por el que se multiplica el gasto en reposo. */
const FACTOR_ACTIVIDAD: Record<NivelActividad, number> = { bajo: 1.2, medio: 1.55, alto: 1.725 };
/** Kcal que se restan (para bajar de peso) o se suman (para subir) por día. */
const AJUSTE_OBJETIVO_KCAL = 500;
/** Margen fuera del cual se avisa que un día no alcanza o se pasa de las kcalDiarias. */
export const MARGEN_AVISO = 0.025;

function edadEn(fechaNacimiento: string, hoy: string): number {
  const [an, mn, dn] = fechaNacimiento.split('-').map(Number);
  const [ah, mh, dh] = hoy.split('-').map(Number);
  const yaCumplio = mh > mn || (mh === mn && dh >= dn);
  return ah - an - (yaCumplio ? 0 : 1);
}

interface DatosParaKcal {
  sexo: Sexo;
  nivelActividad: NivelActividad;
  altura: number;
  fechaNacimiento: string;
}

/** Las calorías diarias que necesita el usuario para ese peso objetivo. "peso" es el último que cargó. */
export function kcalDiarias(datos: DatosParaKcal, peso: number, pesoObjetivo: number, hoy: string): number {
  const base = 10 * peso + 6.25 * datos.altura - 5 * edadEn(datos.fechaNacimiento, hoy);
  const enReposo = datos.sexo === 'masculino' ? base + 5 : base - 161;
  return Math.round(enReposo * FACTOR_ACTIVIDAD[datos.nivelActividad] + Math.sign(pesoObjetivo - peso) * AJUSTE_OBJETIVO_KCAL);
}

/** Si las kcal de un día se alejan más del margen (2,5 %) de las kcalDiarias. */
export function fueraDeMargen(caloriasDelDia: number, kcalDiariasObjetivo: number): boolean {
  return kcalDiariasObjetivo > 0 && Math.abs(caloriasDelDia - kcalDiariasObjetivo) / kcalDiariasObjetivo > MARGEN_AVISO;
}
