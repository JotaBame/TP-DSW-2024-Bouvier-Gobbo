import type { DiaSemana } from '../modules/dieta/comida-dieta.entity.js';

/** Zona horaria para saber qué día es "hoy" si el cliente no lo manda. */
export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';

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
