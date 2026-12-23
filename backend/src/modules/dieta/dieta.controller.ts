// CRUD de dietas, caso de uso "Usuario arma dieta" y listado "Usuario consulta dieta semanal".
import type { Request, Response } from 'express';
import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { Comida } from '../comida/comida.entity.js';
import { Dieta } from './dieta.entity.js';
import { ComidaDieta, DIAS_EN_ORDEN, type DiaSemana } from './comida-dieta.entity.js';
import { buscarDietaSeleccionada } from './dieta.service.js';
import { hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import { presentarDieta, presentarDietaResumen } from './dieta.presentar.js';
import type { DatosDieta } from './dieta.schemas.js';

async function buscarDietaPropia(em: EntityManager, id: number, idUsuario: number) {
  const dieta = await em.findOne(Dieta, { id, usuario: idUsuario }, { populate: ['comidas.comida.alimentos.alimento'] });
  if (!dieta) throw noEncontrado('La dieta');
  return dieta;
}

export async function listar(_req: Request, res: Response) {
  const dietas = await orm().em.find(Dieta, { usuario: idUsuarioActual(res.locals) }, { populate: ['comidas'], orderBy: { fechaCreacion: 'desc', id: 'desc' } });
  res.json({ datos: dietas.map(presentarDietaResumen) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { dia } = res.locals.query as { dia?: DiaSemana };
  res.json({ datos: presentarDieta(await buscarDietaPropia(orm().em, id, idUsuarioActual(res.locals)), dia) });
}

/** La dieta que sigue el usuario, organizada por semana. */
export async function obtenerSeleccionada(_req: Request, res: Response) {
  const { dia } = res.locals.query as { dia?: DiaSemana };
  const dieta = await buscarDietaSeleccionada(orm().em, idUsuarioActual(res.locals));
  res.json({ datos: dieta ? presentarDieta(dieta, dia) : null });
}

/** El usuario elige qué dieta sigue: se desmarcan las demás. */
export async function seleccionar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const dieta = await buscarDietaPropia(em, id, idUsuario);
  await em.nativeUpdate(Dieta, { usuario: idUsuario, id: { $ne: id } }, { seleccionada: false });
  dieta.seleccionada = true;
  await em.flush();
  res.json({ datos: presentarDieta(dieta) });
}

/**
 * Deja el calendario de la dieta igual a la lista recibida.
 * Las ComidaDieta que ya existían (vienen con id) se actualizan, las nuevas se crean y las que faltan se borran.
 * diaSemana "todos" crea la misma comida en los 7 días.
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
      if (!existente) throw new ErrorHttp(400, 'Una de las comidas de la dieta ya no existe. Recargá la página y volvé a intentar.');
      if (item.diaSemana === 'todos') throw new ErrorHttp(400, 'Para repetir una comida todos los días, agregala de nuevo eligiendo "Todos los días".');
      em.assign(existente, { comida: item.comidaId, diaSemana: item.diaSemana, horario: item.horario });
      conservados.add(item.id);
      continue;
    }
    const dias = item.diaSemana === 'todos' ? DIAS_EN_ORDEN : [item.diaSemana];
    for (const diaSemana of dias) {
      dieta.comidas.add(em.create(ComidaDieta, { dieta, comida: item.comidaId, diaSemana, horario: item.horario }));
    }
  }
  for (const [id, cd] of actuales) if (!conservados.has(id)) dieta.comidas.remove(cd);
}

export async function crear(_req: Request, res: Response) {
  const { comidas = [], ...datos } = res.locals.body as DatosDieta;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const dieta = em.create(Dieta, {
    pesoObjetivo: datos.pesoObjetivo!,
    objetivoDieta: datos.objetivoDieta!,
    usuario: idUsuario,
    // El día de hoy en la zona horaria del usuario.
    fechaCreacion: hoyIso(zonaHorariaDe(res.locals)),
  });
  await sincronizarComidas(em, dieta, comidas, idUsuario);
  await em.flush();
  em.clear();
  res.status(201).json({ datos: presentarDieta(await buscarDietaPropia(em, dieta.id, idUsuario)) });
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
  res.json({ datos: presentarDieta(await buscarDietaPropia(em, id, idUsuario)) });
}

export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  await em.remove(await buscarDietaPropia(em, id, idUsuarioActual(res.locals))).flush();
  res.status(204).end();
}
