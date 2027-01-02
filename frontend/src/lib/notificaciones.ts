// Notificaciones del navegador para avisar la hora de cada comida.
// Funcionan mientras la app está abierta en alguna pestaña: el navegador no
// deja programar avisos con la página cerrada sin un servidor de notificaciones push.
import type { ComidaDelDia } from '../models';
import { formatearKcal, porHorarioYCalorias } from './formato';
import { enLista } from './texto';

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
 * Programa un aviso por cada horario de hoy que todavía no llegó y tiene comidas pendientes. Si hay más
 * de una a esa hora, van en el mismo aviso, primero la de más calorías.
 * Devuelve una función que cancela todos los avisos (para cuando cambian los datos).
 */
export function programarAvisos(comidas: ComidaDelDia[], alAbrir: () => void): () => void {
  if (permisoNotificaciones() !== 'granted') return () => {};
  const pendientes = porHorarioYCalorias(
    comidas.filter((c) => c.estado === 'pendiente' && msHasta(c.horario) > 0),
    (c) => c.calorias,
  );
  const porHorario = new Map<string, ComidaDelDia[]>();
  for (const c of pendientes) porHorario.set(c.horario, [...(porHorario.get(c.horario) ?? []), c]);
  const temporizadores = [...porHorario].map(([horario, delHorario]) =>
    window.setTimeout(() => {
      const aviso = new Notification(`Hora de: ${enLista(delHorario.map((c) => c.nombre))}`, {
        body: `${horario} · ${delHorario.map((c) => formatearKcal(c.calorias)).join(' y ')}. ${
          delHorario.length === 1 ? 'Marcala como consumida cuando la comas.' : 'Marcalas como consumidas cuando las comas.'
        }`,
        icon: '/moai.png',
        tag: `comidas-${horario}`,
      });
      aviso.onclick = () => {
        window.focus();
        alAbrir();
        aviso.close();
      };
    }, msHasta(horario)),
  );
  return () => temporizadores.forEach((t) => window.clearTimeout(t));
}
