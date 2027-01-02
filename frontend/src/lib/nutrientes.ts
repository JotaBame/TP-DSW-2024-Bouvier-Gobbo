// Orden de los nutrientes en todas las pantallas: primero proteínas, carbohidratos y grasas, después
// los demás macronutrientes y al final los micro.
import type { TipoNutriente } from '../models';
import { MACROS, macroDe } from './macros';

interface ConTipo {
  nombre: string;
  tipo?: TipoNutriente;
}

/**
 * Ordena primero proteínas, carbohidratos y grasas (en ese orden), después los demás macro y al final
 * los micro. Dentro de esos dos grupos, por "comparar" (por defecto, por nombre). Sin tipo conocido va
 * con los micro.
 */
export function ordenarNutrientes<T extends ConTipo>(lista: T[], comparar: (a: T, b: T) => number = (a, b) => a.nombre.localeCompare(b.nombre, 'es')): T[] {
  const lugar = (n: T) => {
    const m = macroDe(n.nombre);
    return m ? MACROS.indexOf(m) : n.tipo === 'macro' ? MACROS.length : MACROS.length + 1;
  };
  return [...lista].sort((a, b) => lugar(a) - lugar(b) || comparar(a, b));
}

/** La clase de color del nombre de un nutriente: los tres principales llevan el suyo. */
export const colorNutriente = (nombre: string, otro = 'text-slate-600') => macroDe(nombre)?.texto ?? otro;
