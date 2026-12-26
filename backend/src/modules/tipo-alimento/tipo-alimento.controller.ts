// CRUD de tipos de alimento (por ejemplo, "Banana"). Sus variedades son los Alimento.
// Alta, cambio, baja y reactivación: solo admins. Listado y detalle: cualquier usuario logueado.
// El estado de cada Alimento va atado al de su tipo: dar de baja o reactivar un tipo hace lo mismo con todas sus variedades.
import type { Request, Response } from 'express';
import type { FilterQuery } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import type { Confirmar, ParamId } from '../../shared/http/schemas-comunes.js';
import { Alimento } from '../alimento/alimento.entity.js';
import { AlimentoComida } from '../comida/alimento-comida.entity.js';
import { diasConsumidos, pedirConfirmacion } from '../seguimiento/seguimiento.service.js';
import { PORCION_POR_DEFECTO, TipoAlimento } from './tipo-alimento.entity.js';
import { presentarTipoAlimento, presentarTipoAlimentoResumen } from './tipo-alimento.presentar.js';
import type { DatosTipoAlimento, FiltroTiposAlimento } from './tipo-alimento.schemas.js';

const comoTexto = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

export async function listar(_req: Request, res: Response) {
  const filtro = res.locals.query as FiltroTiposAlimento;
  const esAdmin = res.locals.usuario?.esAdmin === true;
  const where: FilterQuery<TipoAlimento> = {};
  if (!(esAdmin && filtro.incluirInactivos)) where.activo = true;
  if (filtro.nombre) where.nombre = { $like: comoTexto(filtro.nombre) };
  if (filtro.vegano) where.esVegano = true;
  if (filtro.vegetariano) where.esVegetariano = true;
  const tipos = await orm().em.find(TipoAlimento, where, { orderBy: { nombre: 'asc' } });
  res.json({ datos: tipos.map(presentarTipoAlimentoResumen) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  res.json({ datos: presentarTipoAlimento(await orm().em.findOneOrFail(TipoAlimento, id, { populate: ['alimentos'] })) });
}

export async function crear(_req: Request, res: Response) {
  const em = orm().em;
  const datos = res.locals.body as Required<DatosTipoAlimento>;
  const tipo = em.create(TipoAlimento, { ...datos, porcionReferencia: datos.porcionReferencia ?? PORCION_POR_DEFECTO });
  await em.flush();
  res.status(201).json({ datos: presentarTipoAlimento(await em.findOneOrFail(TipoAlimento, tipo.id, { populate: ['alimentos'] })) });
}

/**
 * Cambiar la unidad o la porción de un tipo cambia las calorías de sus variedades medidas por unidad.
 * Si alguna ya se consumió en un seguimiento, se pide confirmación antes.
 */
export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { confirmar } = res.locals.query as Confirmar;
  const datos = res.locals.body as DatosTipoAlimento;
  const em = orm().em;
  const tipo = await em.findOneOrFail(TipoAlimento, id, { populate: ['alimentos'] });
  const cambiaElValor =
    (datos.unidadMedida !== undefined && datos.unidadMedida !== tipo.unidadMedida) ||
    (datos.porcionReferencia !== undefined && datos.porcionReferencia !== tipo.porcionReferencia);
  if (cambiaElValor) {
    const dias = await diasConsumidos(em, { comida: { alimentos: { alimento: { tipoAlimento: id } } } });
    pedirConfirmacion(dias, confirmar, `Este tipo de alimento ya figura en comidas consumidas (${dias} en total). Si cambiás la unidad o la porción, también cambian las calorías y los nutrientes de esos días.`);
  }
  em.assign(tipo, datos);
  await em.flush();
  res.json({ datos: presentarTipoAlimento(tipo) });
}

/**
 * Si alguna comida usa una de sus variedades, se da de baja el tipo con todas sus variedades.
 * Si ninguna se usa, se borra el tipo con sus variedades.
 */
export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const tipo = await em.findOneOrFail(TipoAlimento, id, { populate: ['alimentos'] });
  const usos = await em.count(AlimentoComida, { alimento: { tipoAlimento: id } });
  if (usos > 0) {
    tipo.activo = false;
    await em.nativeUpdate(Alimento, { tipoAlimento: id }, { activo: false });
    await em.flush();
    em.clear();
    const actualizado = await em.findOneOrFail(TipoAlimento, id, { populate: ['alimentos'] });
    res.json({
      datos: presentarTipoAlimento(actualizado),
      mensaje: `Lo usan ${usos} comida(s): se dio de baja con todas sus variedades y se notifica a usuarios que lo hayan utilizado.`,
    });
    return;
  }
  await em.remove(tipo).flush();
  res.status(204).end();
}

/** Reactiva el tipo y todas sus variedades. */
export async function reactivar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const tipo = await em.findOneOrFail(TipoAlimento, id);
  tipo.activo = true;
  await em.flush();
  await em.nativeUpdate(Alimento, { tipoAlimento: id }, { activo: true });
  em.clear();
  res.json({ datos: presentarTipoAlimento(await em.findOneOrFail(TipoAlimento, id, { populate: ['alimentos'] })) });
}
