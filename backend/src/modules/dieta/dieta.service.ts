import type { EntityManager } from '@mikro-orm/core';
import { kcalDiarias } from '../calorias/calorias.js';
import { POPULATE_COMIDA } from '../comida/comida.presentar.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { pesoActual } from '../usuario/usuario.service.js';
import type { Dieta } from './dieta.entity.js';

/** Lo que hay que cargar para presentar una dieta con su semana y sus calorías. */
export const POPULATE_DIETA = POPULATE_COMIDA.map((p) => `comidas.comida.${p}` as const);

/**
 * /kcalDiarias de una dieta: con los datos de su usuario, su último peso del historial
 * y el pesoObjetivo de la dieta (ver calorias.ts). "hoy" se usa para la edad.
 */
export async function kcalDiariasDeDieta(em: EntityManager, dieta: Dieta, hoy: string): Promise<number> {
  const usuario = await em.findOneOrFail(Usuario, dieta.usuario.id);
  const peso = (await pesoActual(em, usuario.id)) ?? dieta.pesoObjetivo;
  return kcalDiarias(usuario, peso, dieta.pesoObjetivo, hoy);
}

/** Id de la dieta que sigue el usuario, o null. */
export async function idDietaSeguida(em: EntityManager, idUsuario: number): Promise<number | null> {
  const usuario = await em.findOneOrFail(Usuario, idUsuario);
  return usuario.dietaActual?.id ?? null;
}
