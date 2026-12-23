// Caso de uso "Usuario realiza seguimiento".
// El front avisa con una notificación del navegador cuando llega la hora de cada comida;
// el usuario la marca como consumida y ve cuántas calorías lleva en el día.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import { diaSemanaDe, hoyIso } from '../../shared/fechas.js';
import { caloriasDiarias, porcentaje, redondear } from '../calorias/calorias.js';
import { kcalTotal } from '../comida/comida.presentar.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import { buscarDietaVigente } from '../dieta/dieta.service.js';
import { RegistroComida } from './registro-comida.entity.js';

/** Resumen del día: comidas de la dieta vigente, cuáles se consumieron y las calorías. */
export async function resumenDelDia(_req: Request, res: Response) {
  const fecha = (res.locals.query as { fecha?: string }).fecha ?? hoyIso();
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const usuario = await em.findOneOrFail(Usuario, idUsuario);
  const objetivoDiario = caloriasDiarias(usuario, fecha);
  const dieta = await buscarDietaVigente(em, idUsuario, fecha);
  const dia = diaSemanaDe(fecha);

  if (!dieta) {
    res.json({ datos: { fecha, diaSemana: dia, dieta: null, comidas: [], ...totales(0, 0, 0, 0, objetivoDiario) } });
    return;
  }

  const delDia = dieta.comidas
    .getItems()
    .filter((cd) => cd.diaSemana === dia)
    .sort((a, b) => a.horaAproximada.localeCompare(b.horaAproximada));
  const registros = await em.find(RegistroComida, { comidaDieta: { $in: delDia.map((cd) => cd.id) }, fecha });
  const consumidas = new Map(registros.map((r) => [r.comidaDieta.id, r.creadoEn]));

  const comidas = delDia.map((cd) => ({
    comidaDietaId: cd.id,
    comidaId: cd.comida.id,
    nombre: cd.comida.nombre,
    horaAproximada: cd.horaAproximada,
    kcal: redondear(kcalTotal(cd.comida)),
    consumida: consumidas.has(cd.id),
    consumidaEn: consumidas.get(cd.id) ?? null,
  }));

  const kcalPlan = comidas.reduce((t, c) => t + c.kcal, 0);
  const kcalComidas = comidas.filter((c) => c.consumida).reduce((t, c) => t + c.kcal, 0);
  res.json({
    datos: {
      fecha,
      diaSemana: dia,
      dieta: { id: dieta.id, nombre: dieta.nombre },
      comidas,
      ...totales(kcalComidas, kcalPlan, consumidas.size, comidas.length, objetivoDiario),
    },
  });
}

function totales(kcalConsumidas: number, kcalPlanificadas: number, consumidas: number, total: number, objetivoDiario: number) {
  return {
    kcalConsumidas: redondear(kcalConsumidas),
    kcalPlanificadas: redondear(kcalPlanificadas),
    /** Qué parte de las calorías planeadas para hoy ya consumió. */
    porcentajeDelPlan: porcentaje(kcalConsumidas, kcalPlanificadas),
    comidasConsumidas: consumidas,
    comidasDelDia: total,
    /** Calorías diarias estimadas para el usuario (Mifflin-St Jeor). */
    caloriasDiarias: objetivoDiario,
    porcentajeDelObjetivo: porcentaje(kcalConsumidas, objetivoDiario),
  };
}

/** Busca un lugar de la dieta y verifica que sea del usuario. */
async function lugarPropio(idUsuario: number, comidaDietaId: number) {
  const lugar = await orm().em.findOne(ComidaDieta, { id: comidaDietaId, dieta: { usuario: idUsuario } });
  if (!lugar) throw new ErrorHttp(404, 'Esa comida no está en tus dietas.');
  return lugar;
}

export async function marcarConsumida(_req: Request, res: Response) {
  const { comidaDietaId, fecha = hoyIso() } = res.locals.body as { comidaDietaId: number; fecha?: string };
  const em = orm().em;
  const lugar = await lugarPropio(idUsuarioActual(res.locals), comidaDietaId);
  if (lugar.diaSemana !== diaSemanaDe(fecha)) {
    throw new ErrorHttp(400, `Esa comida es de los ${lugar.diaSemana}, y la fecha ${fecha} es ${diaSemanaDe(fecha)}.`);
  }
  // Si ya estaba marcada no hace nada (marcar dos veces da el mismo resultado).
  const existente = await em.findOne(RegistroComida, { comidaDieta: lugar, fecha });
  if (!existente) {
    em.create(RegistroComida, { comidaDieta: lugar, fecha });
    await em.flush();
  }
  res.status(existente ? 200 : 201).json({ datos: { comidaDietaId, fecha, consumida: true } });
}

export async function desmarcarConsumida(_req: Request, res: Response) {
  const { comidaDietaId } = res.locals.params as { comidaDietaId: number };
  const fecha = (res.locals.query as { fecha?: string }).fecha ?? hoyIso();
  const em = orm().em;
  const lugar = await lugarPropio(idUsuarioActual(res.locals), comidaDietaId);
  await em.nativeDelete(RegistroComida, { comidaDieta: lugar, fecha });
  res.status(204).end();
}
