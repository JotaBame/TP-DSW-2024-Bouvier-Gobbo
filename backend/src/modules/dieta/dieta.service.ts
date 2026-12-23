import type { EntityManager } from '@mikro-orm/core';
import { diaSemanaDe, hoyIso } from '../../shared/fechas.js';
import { redondear } from '../calorias/calorias.js';
import { kcalTotal } from '../comida/comida.presentar.js';
import { Dieta } from './dieta.entity.js';

/** La dieta que el usuario eligió seguir (o null si no eligió ninguna). */
export function buscarDietaSeleccionada(em: EntityManager, idUsuario: number) {
  return em.findOne(Dieta, { usuario: idUsuario, seleccionada: true }, { populate: ['comidas.comida.alimentos.alimento'] });
}

/**
 * /caloriasDiarias del usuario: la suma de las calorías de las comidas del día
 * en la dieta que sigue. Sin dieta seleccionada da 0.
 */
export async function caloriasDiariasDe(em: EntityManager, idUsuario: number, fecha = hoyIso()): Promise<number> {
  const dieta = await buscarDietaSeleccionada(em, idUsuario);
  const diaSemana = diaSemanaDe(fecha);
  const delDia = (dieta?.comidas.getItems() ?? []).filter((cd) => cd.diaSemana === diaSemana);
  return redondear(delDia.reduce((total, cd) => total + kcalTotal(cd.comida), 0));
}
