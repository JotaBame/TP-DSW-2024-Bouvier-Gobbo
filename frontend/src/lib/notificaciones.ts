// Notificaciones del navegador para avisar la hora de cada comida.
// Funcionan mientras la app está abierta en alguna pestaña: el navegador no
// deja programar avisos con la página cerrada sin un servidor de notificaciones push.
import type { ComidaDelDia } from '../models';
import { formatearKcal } from './formato';

export const notificacionesDisponibles = () => typeof window !== 'undefined' && 'Notification' in window;

export function permisoNotificaciones(): NotificationPermission | 'no-disponible' {
  return notificacionesDisponibles() ? Notification.permission : 'no-disponible';
}

export async function pedirPermiso(): Promise<NotificationPermission | 'no-disponible'> {
  if (!notificacionesDisponibles()) return 'no-disponible';
  return Notification.requestPermission();
}

/** Milisegundos desde ahora hasta la hora HH:MM de hoy (negativo si ya pasó). */
export function msHasta(hora: string, ahora = new Date()): number {
  const [h, m] = hora.split(':').map(Number);
  const objetivo = new Date(ahora);
  objetivo.setHours(h, m, 0, 0);
  return objetivo.getTime() - ahora.getTime();
}

/**
 * Programa un aviso para cada comida de hoy que todavía no llegó y sigue pendiente.
 * Devuelve una función que cancela todos los avisos (para cuando cambian los datos).
 */
export function programarAvisos(comidas: ComidaDelDia[], alAbrir: () => void): () => void {
  if (permisoNotificaciones() !== 'granted') return () => {};
  const temporizadores = comidas
    .filter((c) => c.estado === 'pendiente' && msHasta(c.horario) > 0)
    .map((c) =>
      window.setTimeout(() => {
        const aviso = new Notification(`Hora de: ${c.nombre}`, {
          body: `${c.horario} · ${formatearKcal(c.calorias)}. Marcala como consumida cuando la comas.`,
          icon: '/moai.png',
          tag: `comida-${c.seguimientoId}`,
        });
        aviso.onclick = () => {
          window.focus();
          alAbrir();
          aviso.close();
        };
      }, msHasta(c.horario)),
    );
  return () => temporizadores.forEach((t) => window.clearTimeout(t));
}
