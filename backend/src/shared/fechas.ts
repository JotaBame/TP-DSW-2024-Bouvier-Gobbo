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

/** La fecha AAAA-MM-DD que queda "dias" días después (o antes, si es negativo). */
export function sumarDias(fecha: string, dias: number): string {
  const [a, m, d] = fecha.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d + dias)).toISOString().slice(0, 10);
}

/**
 * fechaHora de un SeguimientoDiario: el día y el horario "de reloj" del usuario,
 * guardados como si fueran UTC. Así el día no se corre con la zona horaria del servidor ni de la base.
 */
export function fechaHoraLocal(fecha: string, horario = '00:00'): Date {
  const [a, m, d] = fecha.split('-').map(Number);
  const [h, min] = horario.split(':').map(Number);
  return new Date(Date.UTC(a, m - 1, d, h, min));
}

/** El día AAAA-MM-DD de una fechaHora guardada con fechaHoraLocal. */
export const fechaDe = (fechaHora: Date) => fechaHora.toISOString().slice(0, 10);

/** El horario HH:MM de una fechaHora guardada con fechaHoraLocal. */
export const horarioDe = (fechaHora: Date) => fechaHora.toISOString().slice(11, 16);
