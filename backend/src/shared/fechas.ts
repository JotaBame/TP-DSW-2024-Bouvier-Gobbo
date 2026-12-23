import type { DiaSemana } from '../modules/dieta/comida-dieta.entity.js';

/**
 * Zona horaria de respaldo, solo si el cliente no manda la suya (encabezado X-Zona-Horaria)
 * o manda una que no existe. El servidor no puede saber dónde está cada usuario.
 */
export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';

/** true si es una zona horaria que existe, por ejemplo "America/Argentina/Buenos_Aires". */
export function esZonaHorariaValida(zona: string): boolean {
  try {
    new Intl.DateTimeFormat('en-CA', { timeZone: zona });
    return true;
  } catch {
    return false;
  }
}

/** Fecha de hoy como AAAA-MM-DD en la zona horaria indicada. */
export function hoyIso(zona = ZONA_HORARIA): string {
  // en-CA formatea como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date());
}

/** En el orden de Date.getDay() de JavaScript: domingo = 0. */
const DIAS_POR_INDICE = ['domingo', 'lunes', 'martes', 'miercoles', 'jueves', 'viernes', 'sabado'] as DiaSemana[];

/** Día de la semana de una fecha AAAA-MM-DD. */
export function diaSemanaDe(fecha: string): DiaSemana {
  const [a, m, d] = fecha.split('-').map(Number);
  // Se usa UTC para que la zona horaria del servidor no corra el día.
  return DIAS_POR_INDICE[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}
