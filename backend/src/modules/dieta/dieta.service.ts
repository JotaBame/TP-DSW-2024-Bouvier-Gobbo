import type { EntityManager } from '@mikro-orm/core';
import { Dieta } from './dieta.entity.js';

/** La dieta vigente en una fecha: la de inicio más reciente que ya empezó. */
export function buscarDietaVigente(em: EntityManager, idUsuario: number, fecha: string) {
  return em.findOne(
    Dieta,
    { usuario: idUsuario, fechaInicio: { $lte: fecha } },
    { orderBy: { fechaInicio: 'desc', id: 'desc' }, populate: ['comidas.comida.alimentos.alimento'] },
  );
}
