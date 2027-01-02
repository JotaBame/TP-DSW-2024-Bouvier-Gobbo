// Proteínas, carbohidratos y grasas: cuánto necesita cada día el usuario y cómo se muestran.
// Van antes que todos los demás nutrientes, siempre en el mismo orden y con su color.
import { normalizar } from './texto';

export type ClaveMacro = 'proteinas' | 'carbohidratos' | 'grasas';

/** Gramos de proteína por cada kg del último peso. */
const PROTEINA_POR_KG = 1.6;
/** Parte de las kcal diarias que van en grasas. */
const PARTE_GRASAS = 0.3;
/** Kcal por gramo. */
const KCAL_POR_GRAMO: Record<ClaveMacro, number> = { proteinas: 4, carbohidratos: 4, grasas: 9 };

interface Macro {
  clave: ClaveMacro;
  /** Como se llama el nutriente en la base. */
  nombre: string;
  /** Color del texto y de la barra. */
  texto: string;
  barra: string;
}

export const MACROS: Macro[] = [
  { clave: 'proteinas', nombre: 'Proteínas', texto: 'text-rose-600', barra: 'bg-rose-500' },
  { clave: 'carbohidratos', nombre: 'Carbohidratos', texto: 'text-amber-600', barra: 'bg-amber-400' },
  { clave: 'grasas', nombre: 'Grasas', texto: 'text-emerald-600', barra: 'bg-emerald-500' },
];

/** El macro que corresponde a un nutriente por su nombre, o undefined si es otro nutriente. */
export const macroDe = (nombreNutriente: string) => MACROS.find((m) => normalizar(m.nombre) === normalizar(nombreNutriente));

/**
 * Gramos de cada macro por día: proteínas 1,6 g por kg de peso, grasas el 30 % de las kcal
 * y carbohidratos el resto (nunca menos de 0).
 */
export function macrosDiarios(kcalDiarias: number, peso: number): Record<ClaveMacro, number> {
  const proteinas = PROTEINA_POR_KG * peso;
  const grasas = (PARTE_GRASAS * kcalDiarias) / KCAL_POR_GRAMO.grasas;
  const resto = kcalDiarias - proteinas * KCAL_POR_GRAMO.proteinas - grasas * KCAL_POR_GRAMO.grasas;
  return { proteinas, carbohidratos: Math.max(0, resto / KCAL_POR_GRAMO.carbohidratos), grasas };
}

/** Los gramos de cada macro que hay en una lista de nutrientes (0 si no está). */
export function macrosDe(nutrientes: { nombre: string; cantidad: number }[]): Record<ClaveMacro, number> {
  const suma: Record<ClaveMacro, number> = { proteinas: 0, carbohidratos: 0, grasas: 0 };
  for (const n of nutrientes) {
    const m = macroDe(n.nombre);
    if (m) suma[m.clave] += n.cantidad;
  }
  return suma;
}
