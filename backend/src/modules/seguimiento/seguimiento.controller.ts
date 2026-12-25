// Caso de uso "Usuario realiza seguimiento".
// El front avisa con una notificación del navegador cuando llega el horario de cada comida;
// el usuario la marca como consumida y ve las calorías que lleva en el día.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import { hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import { buscarDietaSeleccionada } from '../dieta/dieta.service.js';
import { resumenDelDia } from './seguimiento.service.js';

/** Resumen del día: las comidas de hoy en la dieta seleccionada, cuáles se consumieron y las calorías. */
export async function resumenDelDiaActual(_req: Request, res: Response) {
  const fecha = (res.locals.query as { fecha?: string }).fecha ?? hoyIso(zonaHorariaDe(res.locals));
  const dieta = await buscarDietaSeleccionada(orm().em, idUsuarioActual(res.locals));
  res.json({ datos: resumenDelDia(dieta, fecha) });
}

/** Marca o desmarca una comida de la dieta como consumida. */
export async function marcar(_req: Request, res: Response) {
  const { comidaDietaId } = res.locals.params as { comidaDietaId: number };
  const { consumida } = res.locals.body as { consumida: boolean };
  const em = orm().em;
  // Solo busca entre las dietas del usuario logueado: así nadie puede marcar comidas de otro.
  const comidaDieta = await em.findOne(ComidaDieta, { id: comidaDietaId, dieta: { usuario: idUsuarioActual(res.locals) } });
  if (!comidaDieta) throw new ErrorHttp(404, 'Esa comida no está en tus dietas.');
  comidaDieta.consumida = consumida;
  await em.flush();
  res.json({ datos: { comidaDietaId, consumida } });
}
