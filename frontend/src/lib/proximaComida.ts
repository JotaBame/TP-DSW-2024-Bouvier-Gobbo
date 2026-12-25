// Textos de la próxima comida del inicio. Cuál es la próxima la decide el backend (GET /api/inicio):
// la primera de hoy sin marcar cuyo horario no pasó o, si no queda ninguna, la del día siguiente que tenga.
import { hoyLocal, NOMBRE_DIA } from './formato';
import type { ProximaComida } from '../models';

/** "08:30" -> minutos desde la medianoche (510). */
function minutosDelDia(horario: string): number {
  const [horas, minutos] = horario.split(':').map(Number);
  return horas * 60 + minutos;
}

const minutosDe = (fecha: Date) => fecha.getHours() * 60 + fecha.getMinutes();

/** true si ya pasó el horario de una comida de hoy (para volver a pedir cuál es la próxima). */
export function yaPaso(horario: string, ahora = new Date()): boolean {
  return minutosDelDia(horario) < minutosDe(ahora);
}

/** Cuánto falta para un horario de hoy, en texto: "en 45 min", "en 2 h 10 min". */
export function textoFaltante(horario: string, ahora = new Date()): string {
  const faltan = minutosDelDia(horario) - minutosDe(ahora);
  if (faltan <= 0) return 'ahora';
  const horas = Math.floor(faltan / 60);
  const minutos = faltan % 60;
  if (horas === 0) return `en ${minutos} min`;
  return minutos === 0 ? `en ${horas} h` : `en ${horas} h ${minutos} min`;
}

/** Cuándo es la próxima comida: "en 45 min" si es hoy, "mañana" o "el miércoles". */
export function cuandoEs(comida: ProximaComida, ahora = new Date()): string {
  if (comida.esHoy) return textoFaltante(comida.horario, ahora);
  const manana = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + 1);
  if (comida.fecha === hoyLocal(manana)) return 'mañana';
  return `el ${NOMBRE_DIA[comida.diaSemana].toLowerCase()}`;
}
