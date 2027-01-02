/** Para buscar sin importar mayúsculas ni tildes: "Plátano" y "platano" coinciden. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** La primera letra en mayúscula: "hoja" → "Hoja". */
export function conMayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);
}

/** Cómo vienen marcadas en la base las variedades con kcal estimadas (ver FuenteDatos). */
const MARCA_ESTIMADA = /\s*\(kcal estimadas(, posiblemente imprecisas)?\)\s*$/i;

/** Qué tan seguras son las kcal de una variedad: de la tabla, estimadas o estimadas y posiblemente imprecisas. */
export type Estimacion = 'no' | 'estimada' | 'imprecisa';

/**
 * Separa la marca de kcal estimadas del nombre de la variedad, para mostrarla aparte y chica:
 * "Galletitas (kcal estimadas)" → { nombre: "Galletitas", estimacion: "estimada" }.
 */
export function separarEstimacion(variedad: string): { nombre: string; estimacion: Estimacion } {
  const marca = MARCA_ESTIMADA.exec(variedad);
  if (!marca) return { nombre: variedad, estimacion: 'no' };
  return { nombre: variedad.slice(0, marca.index), estimacion: marca[1] ? 'imprecisa' : 'estimada' };
}

/** El nombre de la variedad sin la marca de kcal estimadas y con la primera letra en mayúscula. */
export const nombreVariedad = (variedad: string) => conMayuscula(separarEstimacion(variedad).nombre);

/** Junta ["a", "b", "c"] como "a, b y c". */
export function enLista(partes: string[]): string {
  return partes.length <= 1 ? partes.join('') : `${partes.slice(0, -1).join(', ')} y ${partes.at(-1)}`;
}
