import { codigoDeDieta } from '../../shared/codigo-compartir.js';
import { compararConKcalDiarias, redondear } from '../calorias/calorias.js';
import { kcalTotal, tieneAlimentosDadosDeBaja } from '../comida/comida.presentar.js';
import { DIAS_EN_ORDEN, type DiaSemana } from './comida-dieta.entity.js';
import type { Dieta } from './dieta.entity.js';
import type { RespuestaDieta, RespuestaDietaResumen } from './dieta.docs.js';
import type { NecesidadesDiarias } from './dieta.service.js';

/** Nombre del día para los avisos. */
export const NOMBRE_DIA: Record<DiaSemana, string> = {
  domingo: 'domingo',
  lunes: 'lunes',
  martes: 'martes',
  miercoles: 'miércoles',
  jueves: 'jueves',
  viernes: 'viernes',
  sabado: 'sábado',
};

/** "seguida": si es la dieta que sigue el usuario (dieta_actual). */
export function presentarDietaResumen(d: Dieta, idSeguida: number | null): RespuestaDietaResumen {
  return {
    id: d.id,
    fechaCreacion: d.fechaCreacion,
    pesoObjetivo: d.pesoObjetivo,
    objetivoDieta: d.objetivoDieta,
    duracionEnDias: d.duracionEnDias,
    /** No se guarda: lleva adentro la dieta entera, con sus comidas, días y horarios (ver codigo-compartir.ts). */
    codigoCompartir: codigoDeDieta(d),
    seguida: d.id === idSeguida,
    cantidadComidas: d.comidas.length,
  };
}

/**
 * Dieta con su calendario semanal: cada día con sus comidas ordenadas por horario,
 * las calorías del día y cómo se comparan con /kcalDiarias. Con "dia" se muestra solo ese día.
 * "avisos": los días que no alcanzan o se pasan de las kcalDiarias por más del 2,5% (no impide guardarla).
 * Necesita comidas.comida.alimentos.alimento.tipoAlimento cargado.
 */
export function presentarDieta(d: Dieta, idSeguida: number | null, necesidades: NecesidadesDiarias, dia?: DiaSemana): RespuestaDieta {
  const { kcalDiarias, macrosDiarios } = necesidades;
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
        tieneAlimentosDadosDeBaja: tieneAlimentosDadosDeBaja(cd.comida),
      }));
    const calorias = comidas.reduce((t, c) => t + c.calorias, 0);
    return { diaSemana, comidas, calorias, ...compararConKcalDiarias(calorias, kcalDiarias) };
  });

  const avisos = semana
    .filter((s) => s.fueraDeMargen)
    .map((s) => {
      const cuanto = Math.abs(s.porcentajeDiferencia);
      const comparacion = s.diferencia > 0 ? `${cuanto}% más` : `${cuanto}% menos`;
      return `El ${NOMBRE_DIA[s.diaSemana]} suma ${s.calorias} kcal: ${comparacion} de las ${kcalDiarias} kcal diarias que necesitás.`;
    });

  return { ...presentarDietaResumen(d, idSeguida), kcalDiarias, macrosDiarios, semana, avisos };
}
