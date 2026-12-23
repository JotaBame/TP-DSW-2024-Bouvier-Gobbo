import { DiaSemana } from '../modules/dieta/comida-dieta.entity.js';

/** Zona horaria por defecto para saber qué día es "hoy" si el cliente no lo manda. */
export const ZONA_HORARIA = 'America/Argentina/Buenos_Aires';

/** Fecha de hoy como AAAA-MM-DD en la zona horaria indicada. */
export function hoyIso(zona = ZONA_HORARIA): string {
  // en-CA formatea como AAAA-MM-DD
  return new Intl.DateTimeFormat('en-CA', { timeZone: zona }).format(new Date());
}

const DIAS_POR_INDICE = Object.values(DiaSemana); // domingo, lunes, ..., sabado

/** Día de la semana de una fecha AAAA-MM-DD. */
export function diaSemanaDe(fecha: string): DiaSemana {
  const [a, m, d] = fecha.split('-').map(Number);
  // Se usa UTC para que la zona horaria del servidor no corra el día.
  return DIAS_POR_INDICE[new Date(Date.UTC(a, m - 1, d)).getUTCDay()];
}
