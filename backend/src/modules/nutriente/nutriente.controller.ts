// CRUD de nutrientes (CRUD simple). Cualquiera logueado los ve; solo un admin los cambia.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import type { ParamId } from '../../shared/http/esquemas-comunes.js';
import { Nutriente, type TipoNutriente } from './nutriente.entity.js';
import { AlimentoNutriente } from '../alimento/alimento-nutriente.entity.js';

const presentar = ({ id, nombre, unidadMedida, tipo }: Nutriente) => ({ id, nombre, unidadMedida, tipo });

export async function listar(_req: Request, res: Response) {
  const { tipo } = res.locals.query as { tipo?: TipoNutriente };
  const nutrientes = await orm().em.find(Nutriente, tipo ? { tipo } : {}, { orderBy: { tipo: 'asc', nombre: 'asc' } });
  res.json({ datos: nutrientes.map(presentar) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  res.json({ datos: presentar(await orm().em.findOneOrFail(Nutriente, id)) });
}

export async function crear(_req: Request, res: Response) {
  const em = orm().em;
  const nutriente = em.create(Nutriente, res.locals.body);
  await em.flush();
  res.status(201).json({ datos: presentar(nutriente) });
}

export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const nutriente = await em.findOneOrFail(Nutriente, id);
  em.assign(nutriente, res.locals.body);
  await em.flush();
  res.json({ datos: presentar(nutriente) });
}

export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const nutriente = await em.findOneOrFail(Nutriente, id);
  const usos = await em.count(AlimentoNutriente, { nutriente });
  if (usos > 0) {
    throw new ErrorHttp(409, `No se puede borrar: lo usan ${usos} alimento(s). Sacalo de esos alimentos primero.`);
  }
  await em.remove(nutriente).flush();
  res.status(204).end();
}
