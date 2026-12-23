// CRUD de dietas, caso de uso "Usuario arma dieta" y listado "Usuario consulta dieta semanal".
import type { Request, Response } from 'express';
import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { ParamId } from '../../shared/http/esquemas-comunes.js';
import { hoyIso } from '../../shared/fechas.js';
import { Comida } from '../comida/comida.entity.js';
import { Dieta } from './dieta.entity.js';
import { ComidaDieta, type DiaSemana } from './comida-dieta.entity.js';
import { buscarDietaVigente } from './dieta.service.js';
import { presentarDieta, presentarDietaResumen } from './dieta.presentar.js';
import type { DatosDieta } from './dieta.schemas.js';

const POPULATE_DETALLE = ['comidas.comida.alimentos.alimento'] as const;

async function buscarDietaPropia(em: EntityManager, id: number, idUsuario: number) {
  const dieta = await em.findOne(Dieta, { id, usuario: idUsuario }, { populate: POPULATE_DETALLE });
  if (!dieta) throw noEncontrado('La dieta');
  return dieta;
}

async function idVigente(em: EntityManager, idUsuario: number) {
  return (await buscarDietaVigente(em, idUsuario, hoyIso()))?.id;
}

export async function listar(_req: Request, res: Response) {
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const dietas = await em.find(Dieta, { usuario: idUsuario }, { populate: ['comidas'], orderBy: { fechaInicio: 'desc' } });
  const vigente = await idVigente(em, idUsuario);
  res.json({ datos: dietas.map((d) => presentarDietaResumen(d, d.id === vigente)) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { dia } = res.locals.query as { dia?: DiaSemana };
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const dieta = await buscarDietaPropia(em, id, idUsuario);
  res.json({ datos: presentarDieta(dieta, dieta.id === (await idVigente(em, idUsuario)), dia) });
}

export async function obtenerVigente(_req: Request, res: Response) {
  const { dia } = res.locals.query as { dia?: DiaSemana };
  const dieta = await buscarDietaVigente(orm().em, idUsuarioActual(res.locals), hoyIso());
  res.json({ datos: dieta ? presentarDieta(dieta, true, dia) : null });
}

/**
 * Deja el calendario de la dieta igual a la lista recibida.
 * Los lugares con id se actualizan (así no se pierde lo que ya marcaste como consumido),
 * los nuevos se crean y los que faltan se borran.
 */
async function sincronizarComidas(em: EntityManager, dieta: Dieta, lista: NonNullable<DatosDieta['comidas']>, idUsuario: number) {
  const idsComidas = [...new Set(lista.map((c) => c.comidaId))];
  const propias = await em.find(Comida, { id: { $in: idsComidas }, usuario: idUsuario });
  if (propias.length !== idsComidas.length) throw new ErrorHttp(400, 'Alguna comida de la lista no existe o no es tuya.');

  const actuales = new Map(dieta.comidas.getItems().map((cd) => [cd.id, cd]));
  const conservados = new Set<number>();
  for (const item of lista) {
    if (item.id !== undefined) {
      const existente = actuales.get(item.id);
      if (!existente) throw new ErrorHttp(400, `El lugar ${item.id} no es de esta dieta.`);
      em.assign(existente, { comida: item.comidaId, diaSemana: item.diaSemana, horaAproximada: item.horaAproximada });
      conservados.add(item.id);
    } else {
      dieta.comidas.add(em.create(ComidaDieta, { dieta, comida: item.comidaId, diaSemana: item.diaSemana, horaAproximada: item.horaAproximada }));
    }
  }
  for (const [id, cd] of actuales) if (!conservados.has(id)) dieta.comidas.remove(cd);
}

export async function crear(_req: Request, res: Response) {
  const { comidas = [], ...datos } = res.locals.body as DatosDieta;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const dieta = em.create(Dieta, {
    nombre: datos.nombre!,
    fechaInicio: datos.fechaInicio!,
    pesoObjetivo: datos.pesoObjetivo ?? null,
    objetivo: datos.objetivo ?? null,
    usuario: idUsuario,
  });
  await sincronizarComidas(em, dieta, comidas, idUsuario);
  await em.flush();
  em.clear();
  const creada = await buscarDietaPropia(em, dieta.id, idUsuario);
  res.status(201).json({ datos: presentarDieta(creada, creada.id === (await idVigente(em, idUsuario))) });
}

export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { comidas, ...datos } = res.locals.body as DatosDieta;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const dieta = await buscarDietaPropia(em, id, idUsuario);
  em.assign(dieta, datos);
  if (comidas) await sincronizarComidas(em, dieta, comidas, idUsuario);
  await em.flush();
  em.clear();
  const modificada = await buscarDietaPropia(em, id, idUsuario);
  res.json({ datos: presentarDieta(modificada, modificada.id === (await idVigente(em, idUsuario))) });
}

export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  await em.remove(await buscarDietaPropia(em, id, idUsuarioActual(res.locals))).flush();
  res.status(204).end();
}
