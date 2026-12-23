import { redondear } from '../calorias/calorias.js';
import { kcalTotal } from '../comida/comida.presentar.js';
import { DIAS_EN_ORDEN, type DiaSemana } from './comida-dieta.entity.js';
import type { Dieta } from './dieta.entity.js';

export function presentarDietaResumen(d: Dieta, vigente: boolean) {
  return {
    id: d.id,
    nombre: d.nombre,
    fechaInicio: d.fechaInicio,
    pesoObjetivo: d.pesoObjetivo ?? null,
    objetivo: d.objetivo ?? null,
    cantidadComidas: d.comidas.length,
    vigente,
  };
}

/**
 * Dieta con su calendario semanal: cada día con sus comidas ordenadas por hora
 * y las calorías del día. Con "dia" se muestra solo ese día.
 * Necesita comidas.comida.alimentos.alimento cargado.
 */
export function presentarDieta(d: Dieta, vigente: boolean, dia?: DiaSemana) {
  const dias = (dia ? [dia] : DIAS_EN_ORDEN).map((diaSemana) => {
    const comidas = d.comidas
      .getItems()
      .filter((cd) => cd.diaSemana === diaSemana)
      .sort((a, b) => a.horaAproximada.localeCompare(b.horaAproximada))
      .map((cd) => ({
        id: cd.id,
        comidaId: cd.comida.id,
        nombre: cd.comida.nombre,
        horaAproximada: cd.horaAproximada,
        kcal: redondear(kcalTotal(cd.comida)),
      }));
    return { diaSemana, comidas, kcal: redondear(comidas.reduce((t, c) => t + c.kcal, 0)) };
  });
  return { ...presentarDietaResumen(d, vigente), semana: dias };
}
