// Tarea del servidor: una vez por día borra los seguimientos de más de 3 meses, de todos los usuarios.
// (Los pendientes y omitidos de cada usuario se dejan al día cuando usa la app, con su zona horaria.)
import type { MikroORM } from '@mikro-orm/mysql';
import { borrarSeguimientosViejos } from './seguimiento.service.js';

/** Cada cuánto corre: 24 horas. */
const INTERVALO_MS = 24 * 60 * 60 * 1000;

async function limpiar(orm: MikroORM) {
  try {
    const borrados = await borrarSeguimientosViejos(orm.em.fork());
    if (borrados) console.log(`Seguimientos de más de 3 meses borrados: ${borrados}`);
  } catch (error) {
    console.error('No se pudieron borrar los seguimientos viejos:', error);
  }
}

/** Corre una vez al arrancar y después cada 24 horas. Devuelve el timer para poder pararlo al cerrar. */
export function programarLimpieza(orm: MikroORM): NodeJS.Timeout {
  void limpiar(orm);
  const timer = setInterval(() => void limpiar(orm), INTERVALO_MS);
  timer.unref();
  return timer;
}
