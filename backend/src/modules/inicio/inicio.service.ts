// Cálculos de la pantalla de inicio. Son funciones puras (no tocan la base), así se pueden testear solas.
import { diasEntre, sumarDias } from '../../shared/fechas.js';
import type { Dieta } from '../dieta/dieta.entity.js';
import { comidasDelDia, presentarComidaDelDia } from '../seguimiento/seguimiento.service.js';

/** Cuántos días hacia adelante se busca la próxima comida: una semana entera. */
const DIAS_A_BUSCAR = 7;

/**
 * La próxima comida de la dieta: la primera de hoy que no se consumió y cuyo horario
 * todavía no pasó. Si hoy no queda ninguna, la primera de los días siguientes.
 * null si la dieta no tiene comidas.
 */
export function proximaComida(dieta: Dieta | null, hoy: string, ahora: string) {
  const deHoy = comidasDelDia(dieta, hoy).find((cd) => !cd.consumida && cd.horario >= ahora);
  if (deHoy) return { ...presentarComidaDelDia(deHoy), fecha: hoy, esHoy: true };

  for (let dias = 1; dias <= DIAS_A_BUSCAR; dias++) {
    const fecha = sumarDias(hoy, dias);
    const primera = comidasDelDia(dieta, fecha)[0];
    if (primera) return { ...presentarComidaDelDia(primera), fecha, esHoy: false };
  }
  return null;
}

/**
 * Cuánto lleva con la dieta, contando desde su fecha de creación
 * (el modelo no guarda desde cuándo la sigue), y cuántas comidas de la semana marcó.
 * Necesita comidas cargado.
 */
export function avanceDeLaDieta(dieta: Dieta, hoy: string) {
  const dias = Math.max(0, diasEntre(dieta.fechaCreacion, hoy));
  const comidas = dieta.comidas.getItems();
  return {
    diasConLaDieta: dias,
    /** Semanas completas desde que se creó. */
    semanasConLaDieta: Math.floor(dias / 7),
    /** Comidas marcadas como consumidas en toda la semana de la dieta. */
    comidasMarcadasEnLaSemana: comidas.filter((cd) => cd.consumida).length,
    comidasDeLaSemana: comidas.length,
  };
}
