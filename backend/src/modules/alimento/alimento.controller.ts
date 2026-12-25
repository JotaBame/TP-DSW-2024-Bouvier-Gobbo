// CRUD de alimentos. Alta, cambio y baja: solo admins (casos de uso "Admin añade alimento"
// y "Admin elimina alimento"). Listado con filtros y detalle: cualquiera, aunque no tenga cuenta.
import type { Request, Response } from 'express';
import type { EntityManager, FilterQuery } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { Rol } from '../usuario/usuario.entity.js';
import { Nutriente } from '../nutriente/nutriente.entity.js';
import { AlimentoComida } from '../comida/alimento-comida.entity.js';
import { Alimento } from './alimento.entity.js';
import { AlimentoNutriente } from './alimento-nutriente.entity.js';
import { presentarAlimento, presentarAlimentoResumen } from './alimento.presentar.js';
import type { DatosAlimento, FiltroAlimentos } from './alimento.schemas.js';

/** Escapa % y _ para que se busquen como texto y no como comodines de LIKE. */
const comoTexto = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

export async function listar(_req: Request, res: Response) {
  const filtro = res.locals.query as FiltroAlimentos;
  const esAdmin = res.locals.usuario?.rol === Rol.ADMIN;
  const where: FilterQuery<Alimento> = {};
  if (!(esAdmin && filtro.incluirInactivos)) where.activo = true;
  if (filtro.nombre) where.nombre = { $like: comoTexto(filtro.nombre) };
  if (filtro.marca) where.marca = { $like: comoTexto(filtro.marca) };
  if (filtro.vegano) where.esVegano = true;
  if (filtro.vegetariano) where.esVegetariano = true;
  if (filtro.nutriente) where.nutrientes = { nutriente: filtro.nutriente, cantidadCada100g: { $gt: 0 } };
  const alimentos = await orm().em.find(Alimento, where, { orderBy: { nombre: 'asc', marca: 'asc' } });
  res.json({ datos: alimentos.map(presentarAlimentoResumen) });
}

async function buscarConNutrientes(em: EntityManager, id: number) {
  return em.findOneOrFail(Alimento, id, { populate: ['nutrientes.nutriente'] });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  res.json({ datos: presentarAlimento(await buscarConNutrientes(orm().em, id)) });
}

/**
 * Deja los nutrientes del alimento iguales a la lista recibida:
 * actualiza los que siguen, agrega los nuevos y saca los que ya no están.
 */
async function sincronizarNutrientes(em: EntityManager, alimento: Alimento, lista: NonNullable<DatosAlimento['nutrientes']>) {
  const pedidos = new Map(lista.map((n) => [n.nutrienteId, n.cantidadCada100g]));
  const existentes = await em.find(Nutriente, { id: { $in: [...pedidos.keys()] } });
  if (existentes.length !== pedidos.size) throw new ErrorHttp(400, 'Algún nutriente de la lista no existe.');

  for (const actual of alimento.nutrientes.getItems()) {
    const cantidad = pedidos.get(actual.nutriente.id);
    if (cantidad === undefined) alimento.nutrientes.remove(actual);
    else {
      actual.cantidadCada100g = cantidad;
      pedidos.delete(actual.nutriente.id);
    }
  }
  for (const [nutrienteId, cantidadCada100g] of pedidos) {
    alimento.nutrientes.add(em.create(AlimentoNutriente, { alimento, nutriente: nutrienteId, cantidadCada100g }));
  }
}

export async function crear(_req: Request, res: Response) {
  const { nutrientes = [], ...datos } = res.locals.body as DatosAlimento;
  const em = orm().em;
  const alimento = em.create(Alimento, datos as Required<typeof datos>);
  await sincronizarNutrientes(em, alimento, nutrientes);
  await em.flush();
  res.status(201).json({ datos: presentarAlimento(await buscarConNutrientes(em, alimento.id)) });
}

export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { nutrientes, ...datos } = res.locals.body as DatosAlimento;
  const em = orm().em;
  const alimento = await buscarConNutrientes(em, id);
  em.assign(alimento, datos);
  if (alimento.esVegano && !alimento.esVegetariano) {
    throw new ErrorHttp(400, 'Un alimento vegano también es vegetariano.');
  }
  if (nutrientes) await sincronizarNutrientes(em, alimento, nutrientes);
  await em.flush();
  res.json({ datos: presentarAlimento(alimento) });
}

/**
 * Caso de uso "Admin elimina alimento".
 * Si alguna comida lo usa, se da de baja: deja de aparecer para comidas nuevas
 * y se notifica a usuarios que lo hayan utilizado con un cartel en esas comidas. Si nadie lo usa, se borra.
 */
export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const alimento = await em.findOneOrFail(Alimento, id);
  const usos = await em.count(AlimentoComida, { alimento });
  if (usos > 0) {
    alimento.activo = false;
    await em.flush();
    res.json({
      datos: presentarAlimentoResumen(alimento),
      mensaje: `Lo usan ${usos} comida(s): se dio de baja y se notifica a usuarios que lo hayan utilizado.`,
    });
    return;
  }
  await em.remove(alimento).flush();
  res.status(204).end();
}

/** Vuelve a activar un alimento dado de baja. */
export async function reactivar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const alimento = await em.findOneOrFail(Alimento, id);
  alimento.activo = true;
  await em.flush();
  res.json({ datos: presentarAlimentoResumen(alimento) });
}
