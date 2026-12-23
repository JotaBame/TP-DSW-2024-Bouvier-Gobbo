import { redondear } from '../calorias/calorias.js';
import { kcalTotal, tieneAlimentosDadosDeBaja } from '../comida/comida.presentar.js';
import { DIAS_EN_ORDEN, type DiaSemana } from './comida-dieta.entity.js';
import type { Dieta } from './dieta.entity.js';

export function presentarDietaResumen(d: Dieta) {
  return {
    id: d.id,
    fechaCreacion: d.fechaCreacion,
    pesoObjetivo: d.pesoObjetivo,
    objetivoDieta: d.objetivoDieta,
    seleccionada: d.seleccionada,
    cantidadComidas: d.comidas.length,
  };
}

/**
 * Dieta con su calendario semanal: cada día con sus comidas ordenadas por horario
 * y las calorías del día. Con "dia" se muestra solo ese día.
 * Necesita comidas.comida.alimentos.alimento cargado.
 */
export function presentarDieta(d: Dieta, dia?: DiaSemana) {
  const semana = (dia ? [dia] : DIAS_EN_ORDEN).map((diaSemana) => {
    const comidas = d.comidas
      .getItems()
      .filter((cd) => cd.diaSemana === diaSemana)
      .sort((a, b) => a.horario.localeCompare(b.horario))
      .map((cd) => ({
        id: cd.id,
        comidaId: cd.comida.id,
        nombre: cd.comida.nombre,
        horario: cd.horario,
        calorias: redondear(kcalTotal(cd.comida)),
        consumida: cd.consumida,
        tieneAlimentosDadosDeBaja: tieneAlimentosDadosDeBaja(cd.comida),
      }));
    return { diaSemana, comidas, calorias: redondear(comidas.reduce((t, c) => t + c.calorias, 0)) };
  });
  return { ...presentarDietaResumen(d), semana };
}
