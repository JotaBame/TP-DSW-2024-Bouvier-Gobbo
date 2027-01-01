// Orden de los nutrientes en todas las pantallas: primero los macronutrientes y después los micro.
import type { TipoNutriente } from '../models';

interface ConTipo {
  nombre: string;
  tipo?: TipoNutriente;
}

/**
 * Ordena primero los macro y después los micro. Dentro de cada grupo, por "comparar" (por defecto,
 * por nombre). Sin tipo conocido va con los micro.
 */
export function ordenarNutrientes<T extends ConTipo>(lista: T[], comparar: (a: T, b: T) => number = (a, b) => a.nombre.localeCompare(b.nombre, 'es')): T[] {
  const grupo = (n: T) => (n.tipo === 'macro' ? 0 : 1);
  return [...lista].sort((a, b) => grupo(a) - grupo(b) || comparar(a, b));
}
