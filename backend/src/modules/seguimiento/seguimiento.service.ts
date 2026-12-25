import { diaSemanaDe } from '../../shared/fechas.js';
import { porcentaje, redondear } from '../calorias/calorias.js';
import { kcalTotal, tieneAlimentosDadosDeBaja } from '../comida/comida.presentar.js';
import type { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import type { Dieta } from '../dieta/dieta.entity.js';

/** Una comida de la dieta como la ve el seguimiento. Necesita comida.alimentos.alimento cargado. */
export function presentarComidaDelDia(cd: ComidaDieta) {
  return {
    comidaDietaId: cd.id,
    comidaId: cd.comida.id,
    nombre: cd.comida.nombre,
    diaSemana: cd.diaSemana,
    horario: cd.horario,
    calorias: redondear(kcalTotal(cd.comida)),
    consumida: cd.consumida,
    tieneAlimentosDadosDeBaja: tieneAlimentosDadosDeBaja(cd.comida),
  };
}

/** Las comidas de la dieta en un día de la semana, ordenadas por horario. */
export function comidasDelDia(dieta: Dieta | null, fecha: string) {
  const diaSemana = diaSemanaDe(fecha);
  return (dieta?.comidas.getItems() ?? [])
    .filter((cd) => cd.diaSemana === diaSemana)
    .sort((a, b) => a.horario.localeCompare(b.horario));
}

/**
 * Resumen de un día: las comidas de ese día en la dieta seleccionada, cuáles se consumieron y las calorías.
 * Lo usan el seguimiento y la pantalla de inicio.
 */
export function resumenDelDia(dieta: Dieta | null, fecha: string) {
  const comidas = comidasDelDia(dieta, fecha).map(presentarComidaDelDia);
  const consumidas = comidas.filter((c) => c.consumida);
  // /caloriasDiarias: la suma de las calorías de las comidas del día.
  const caloriasDiarias = comidas.reduce((t, c) => t + c.calorias, 0);
  const caloriasConsumidas = consumidas.reduce((t, c) => t + c.calorias, 0);

  return {
    fecha,
    diaSemana: diaSemanaDe(fecha),
    dieta: dieta ? { id: dieta.id, objetivoDieta: dieta.objetivoDieta } : null,
    comidas,
    caloriasConsumidas: redondear(caloriasConsumidas),
    caloriasDiarias: redondear(caloriasDiarias),
    comidasConsumidas: consumidas.length,
    comidasDelDia: comidas.length,
    /** Qué parte de las comidas del día ya consumió. */
    porcentajeDeComidas: porcentaje(consumidas.length, comidas.length),
    /** Qué parte de las calorías diarias ya consumió. */
    porcentajeDeCalorias: porcentaje(caloriasConsumidas, caloriasDiarias),
  };
}

