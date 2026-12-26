// Códigos para compartir comidas y dietas: 8 letras mayúsculas y números, al azar.
// Cualquier usuario puede usar un código para copiar esa comida o dieta.
import { randomInt } from 'node:crypto';
import type { EntityManager } from '@mikro-orm/core';
import { Comida } from '../../modules/comida/comida.entity.js';
import { Dieta } from '../../modules/dieta/dieta.entity.js';

export const LARGO_CODIGO = 8;
const CARACTERES = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
/** Hay 36^8 códigos posibles: repetir uno es casi imposible, pero igual se prueba otro si pasa. */
const INTENTOS = 5;

export function codigoAlAzar(): string {
  return Array.from({ length: LARGO_CODIGO }, () => CARACTERES[randomInt(CARACTERES.length)]).join('');
}

/** Un código que todavía no usa ninguna comida (o dieta, según la entidad). */
export async function generarCodigoCompartir(em: EntityManager, entidad: typeof Comida | typeof Dieta): Promise<string> {
  for (let i = 0; i < INTENTOS; i++) {
    const codigo = codigoAlAzar();
    if ((await em.count(entidad, { codigoCompartir: codigo })) === 0) return codigo;
  }
  throw new Error('No se pudo generar un código para compartir.');
}
