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

/** Hora actual como HH:MM (24 h) en la zona horaria indicada. */
export function horaActual(zona = ZONA_HORARIA): string {
  const partes = new Intl.DateTimeFormat('en-GB', { timeZone: zona, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const valor = (tipo: string) => partes.find((p) => p.type === tipo)?.value ?? '00';
  return `${valor('hour')}:${valor('minute')}`;
}

/** Días enteros que hay de una fecha AAAA-MM-DD a otra. Negativo si "hasta" es anterior. */
export function diasEntre(desde: string, hasta: string): number {
  const aUtc = (fecha: string) => {
    const [a, m, d] = fecha.split('-').map(Number);
    return Date.UTC(a, m - 1, d);
  };
  const MS_POR_DIA = 24 * 60 * 60 * 1000;
  return Math.round((aUtc(hasta) - aUtc(desde)) / MS_POR_DIA);
}

/** La fecha AAAA-MM-DD que queda "dias" días después (o antes, si es negativo). */
export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}
