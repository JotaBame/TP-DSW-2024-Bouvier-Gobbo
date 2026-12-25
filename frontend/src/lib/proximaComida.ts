// Cuál es la próxima comida del día para mostrar en el inicio.
import type { ComidaDelDia } from '../models';

/** "08:30" -> minutos desde la medianoche (510). */
function minutosDelDia(horario: string): number {
  const [horas, minutos] = horario.split(':').map(Number);
  return horas * 60 + minutos;
}

/**
 * La primera comida de hoy que todavía no está marcada y cuyo horario no pasó.
 * Si no queda ninguna, devuelve null: no se adelanta la de mañana.
 */
export function proximaComida(comidas: ComidaDelDia[], ahora = new Date()): ComidaDelDia | null {
  const minutosAhora = ahora.getHours() * 60 + ahora.getMinutes();
  const pendientes = comidas
    .filter((c) => !c.consumida && minutosDelDia(c.horario) >= minutosAhora)
    .sort((a, b) => minutosDelDia(a.horario) - minutosDelDia(b.horario));
  return pendientes[0] ?? null;
}

/** Cuánto falta para un horario de hoy, en texto: "en 45 min", "en 2 h 10 min". */
export function textoFaltante(horario: string, ahora = new Date()): string {
  const faltan = minutosDelDia(horario) - (ahora.getHours() * 60 + ahora.getMinutes());
  if (faltan <= 0) return 'ahora';
  const horas = Math.floor(faltan / 60);
  const minutos = faltan % 60;
  if (horas === 0) return `en ${minutos} min`;
  return minutos === 0 ? `en ${horas} h` : `en ${horas} h ${minutos} min`;
}
