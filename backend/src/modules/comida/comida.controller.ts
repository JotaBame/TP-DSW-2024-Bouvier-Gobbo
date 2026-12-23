// CRUD de comidas y caso de uso "Usuario arma comida".
// Cada usuario trabaja solo con sus propias comidas.
import type { Request, Response } from 'express';
import type { EntityManager, FilterQuery } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { Alimento, UnidadAlimento, UNIDADES_MAXIMAS_POR_COMIDA } from '../alimento/alimento.entity.js';
import { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import { Comida } from './comida.entity.js';
import { AlimentoComida } from './alimento-comida.entity.js';
import { presentarComida, presentarComidaResumen } from './comida.presentar.js';
import type { DatosComida, FiltroComidas } from './comida.schemas.js';

/** Busca una comida del usuario. Si es de otro, responde 404 (no revela que existe). */
export async function buscarComidaPropia(em: EntityManager, id: number, idUsuario: number, detalle = false) {
  const comida = await em.findOne(
    Comida,
    { id, usuario: idUsuario },
    { populate: detalle ? ['alimentos.alimento.nutrientes.nutriente'] : ['alimentos.alimento'] },
  );
  if (!comida) throw noEncontrado('La comida');
  return comida;
}

export async function listar(_req: Request, res: Response) {
  const { nombre, vegana, vegetariana, nutriente } = res.locals.query as FiltroComidas;
  const where: FilterQuery<Comida> = { usuario: idUsuarioActual(res.locals) };
  if (nombre) where.nombre = { $like: `%${nombre.replace(/[\\%_]/g, '\\$&')}%` };
  const comidas = await orm().em.find(Comida, where, { populate: ['alimentos.alimento.nutrientes'], orderBy: { nombre: 'asc' } });

  // Los filtros miran los alimentos de cada comida. Una comida sin alimentos no es vegana ni vegetariana.
  const filtradas = comidas.filter((c) => {
    const alimentos = c.alimentos.getItems().map((ac) => ac.alimento);
    if (vegana && !(alimentos.length > 0 && alimentos.every((a) => a.esVegano))) return false;
    if (vegetariana && !(alimentos.length > 0 && alimentos.every((a) => a.esVegetariano))) return false;
    if (nutriente && !alimentos.some((a) => a.nutrientes.getItems().some((an) => an.nutriente.id === nutriente))) return false;
    return true;
  });
  res.json({ datos: filtradas.map(presentarComidaResumen) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  res.json({ datos: presentarComida(await buscarComidaPropia(orm().em, id, idUsuarioActual(res.locals), true)) });
}

/** Deja los alimentos de la comida iguales a la lista recibida. */
async function sincronizarAlimentos(em: EntityManager, comida: Comida, lista: NonNullable<DatosComida['alimentos']>) {
  const pedidos = new Map(lista.map((a) => [a.alimentoId, a.cantidadUnidad]));
  const yaEstan = new Set(comida.alimentos.getItems().map((ca) => ca.alimento.id));
  // Los alimentos nuevos tienen que existir y estar activos; los que ya estaban pueden quedar aunque se hayan dado de baja.
  const nuevos = [...pedidos.keys()].filter((id) => !yaEstan.has(id));
  const disponibles = await em.find(Alimento, { id: { $in: nuevos }, activo: true });
  if (disponibles.length !== nuevos.length) throw new ErrorHttp(400, 'Algún alimento de la lista no existe o fue dado de baja.');

  // Los alimentos que van por unidad (por ejemplo, huevos) tienen un tope por comida.
  const deLaComida = [...comida.alimentos.getItems().map((ac) => ac.alimento), ...disponibles];
  for (const alimento of deLaComida) {
    const cantidad = pedidos.get(alimento.id);
    if (alimento.unidadMedida === UnidadAlimento.UNIDAD && cantidad !== undefined && cantidad > UNIDADES_MAXIMAS_POR_COMIDA) {
      throw new ErrorHttp(400, `${alimento.nombre} va por unidad: una comida puede llevar hasta ${UNIDADES_MAXIMAS_POR_COMIDA}.`);
    }
  }

  for (const actual of comida.alimentos.getItems()) {
    const cantidadUnidad = pedidos.get(actual.alimento.id);
    if (cantidadUnidad === undefined) comida.alimentos.remove(actual);
    else actual.cantidadUnidad = cantidadUnidad;
  }
  for (const alimento of disponibles) {
    comida.alimentos.add(em.create(AlimentoComida, { comida, alimento, cantidadUnidad: pedidos.get(alimento.id)! }));
  }
}

export async function crear(_req: Request, res: Response) {
  const { alimentos = [], ...datos } = res.locals.body as DatosComida;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const comida = em.create(Comida, { nombre: datos.nombre!, descripcion: datos.descripcion!, usuario: idUsuario });
  await sincronizarAlimentos(em, comida, alimentos);
  await em.flush();
  em.clear();
  res.status(201).json({ datos: presentarComida(await buscarComidaPropia(em, comida.id, idUsuario, true)) });
}

export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { alimentos, ...datos } = res.locals.body as DatosComida;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const comida = await buscarComidaPropia(em, id, idUsuario);
  em.assign(comida, datos);
  if (alimentos) await sincronizarAlimentos(em, comida, alimentos);
  await em.flush();
  em.clear();
  res.json({ datos: presentarComida(await buscarComidaPropia(em, id, idUsuario, true)) });
}

export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const comida = await buscarComidaPropia(em, id, idUsuarioActual(res.locals));
  const enDietas = await em.count(ComidaDieta, { comida });
  if (enDietas > 0) {
    throw new ErrorHttp(409, `No se puede borrar: aparece ${enDietas} ${enDietas === 1 ? 'vez' : 'veces'} en tus dietas. Sacala de ahí primero.`);
  }
  await em.remove(comida).flush();
  res.status(204).end();
}
