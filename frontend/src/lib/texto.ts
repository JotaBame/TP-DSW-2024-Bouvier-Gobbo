/** Para buscar sin importar mayúsculas ni tildes: "Plátano" y "platano" coinciden. */
export function normalizar(texto: string): string {
  return texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
}

/** La primera letra en mayúscula: "hoja" → "Hoja". */
export function conMayuscula(texto: string): string {
  return texto.charAt(0).toLocaleUpperCase('es') + texto.slice(1);
}
