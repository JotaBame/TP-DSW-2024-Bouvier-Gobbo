// CRUD de nutrientes (CRUD simple). Cualquiera logueado los ve; solo un admin los cambia.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { Nutriente, type TipoNutriente } from './nutriente.entity.js';
import type { RespuestaAlimentoQueLoUsa, RespuestaNutriente } from './nutriente.docs.js';
import { NutrienteAlimento } from '../alimento/nutriente-alimento.entity.js';

const presentar = ({ id, nombre, unidadMedida, tipo }: Nutriente): RespuestaNutriente => ({ id, nombre, unidadMedida, tipo });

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

/** Alimentos que tienen cargado este nutriente. El admin los ve antes de confirmar el borrado. */
export async function alimentosQueLoUsan(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  await em.findOneOrFail(Nutriente, id);
  const usos = await em.find(
    NutrienteAlimento,
    { nutriente: id },
    { populate: ['alimento.tipoAlimento'], orderBy: { alimento: { tipoAlimento: { nombre: 'asc' }, variedad: 'asc' } } },
  );
  res.json({ datos: usos.map(({ alimento: a }): RespuestaAlimentoQueLoUsa => ({ id: a.id, nombre: a.tipoAlimento.nombre, variedad: a.variedad })) });
}

/**
 * Borra un nutriente. Si algún alimento lo usa, hace falta confirmarlo con sacarDeAlimentos=true:
 * entonces se saca de todos esos alimentos y se borra, todo junto (si algo falla, no cambia nada).
 */
export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { sacarDeAlimentos } = res.locals.query as { sacarDeAlimentos?: boolean };
  const em = orm().em;
  const nutriente = await em.findOneOrFail(Nutriente, id);
  const usos = await em.count(NutrienteAlimento, { nutriente });
  if (usos > 0 && !sacarDeAlimentos) {
    throw new ErrorHttp(409, `Lo usan ${usos} alimento(s). Para borrarlo, confirmá que se saque de todos (también cambian los nutrientes de las comidas ya consumidas).`);
  }
  await em.transactional(async (tx) => {
    await tx.nativeDelete(NutrienteAlimento, { nutriente: id });
    await tx.nativeDelete(Nutriente, { id });
  });
  res.status(204).end();
}
