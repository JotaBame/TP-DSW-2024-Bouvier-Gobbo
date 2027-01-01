// CRUD de tipos de alimento (por ejemplo, "Banana"). Sus variedades son los Alimento.
// Alta, cambio, baja y reactivación: solo admins. Listado y detalle: cualquier usuario logueado.
// El estado de cada Alimento va atado al de su tipo: dar de baja o reactivar un tipo hace lo mismo con todas sus variedades.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { buscarTipos, pagina, palabrasDe } from '../alimento/busqueda.js';
import { noEncontrado } from '../../shared/http/errores.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { Alimento } from '../alimento/alimento.entity.js';
import { AlimentoComida } from '../comida/alimento-comida.entity.js';
import { sinActivoSiNoEsAdmin } from '../../shared/http/solo-admin.js';
import { PORCION_POR_DEFECTO, TipoAlimento } from './tipo-alimento.entity.js';
import { presentarTipoAlimento, presentarTipoAlimentoResumen } from './tipo-alimento.presentar.js';
import type { DatosTipoAlimento, FiltroTiposAlimento } from './tipo-alimento.schemas.js';

/**
 * Buscador de tipos de alimento (el de "armar comida"). Si el tipo aparece por una de sus variedades,
 * trae en `coincidencia` la que mejor coincide. Quien no es admin no ve los tipos sin variedades activas.
 */
export async function listar(_req: Request, res: Response) {
  const filtro = res.locals.query as FiltroTiposAlimento;
  const esAdmin = res.locals.usuario?.esAdmin === true;
  const em = orm().em;
  const encontrados = await buscarTipos(
    em,
    {
      palabras: palabrasDe(filtro.nombre),
      soloActivos: !(esAdmin && filtro.incluirInactivos),
      vegano: filtro.vegano,
      vegetariano: filtro.vegetariano,
    },
    esAdmin,
    filtro.orden,
  );
  const { items, hayMas } = pagina(encontrados, filtro.pagina);
  const porId = new Map((await em.find(TipoAlimento, { id: { $in: items.map((t) => t.id) } })).map((t) => [t.id, t]));
  res.json({
    datos: items.map(({ id, coincidencia, ...variedades }) => ({
      ...sinActivoSiNoEsAdmin(presentarTipoAlimentoResumen(porId.get(id)!), esAdmin),
      ...variedades,
      ...(coincidencia && { coincidencia }),
    })),
    hayMas,
    pagina: filtro.pagina,
  });
}

/** Quien no es admin no ve las variedades dadas de baja ni el dato "activo". */
export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const esAdmin = res.locals.usuario?.esAdmin === true;
  const encontrado = await orm().em.findOneOrFail(TipoAlimento, id, { populate: ['alimentos'] });
  // La ficha de un tipo dado de baja la ve solo el admin.
  if (!esAdmin && !encontrado.activo) throw noEncontrado('El tipo de alimento');
  const tipo = presentarTipoAlimento(encontrado);
  if (esAdmin) {
    res.json({ datos: tipo });
    return;
  }
  const { activo: _activo, alimentos, ...resto } = tipo;
  res.json({ datos: { ...resto, alimentos: alimentos.filter((a) => a.activo).map(({ activo: _a, ...variedad }) => variedad) } });
}

export async function crear(_req: Request, res: Response) {
  const em = orm().em;
  const datos = res.locals.body as Required<DatosTipoAlimento>;
  const tipo = em.create(TipoAlimento, { ...datos, porcionReferencia: datos.porcionReferencia ?? PORCION_POR_DEFECTO });
  await em.flush();
  res.status(201).json({ datos: presentarTipoAlimento(await em.findOneOrFail(TipoAlimento, tipo.id, { populate: ['alimentos'] })) });
}

/**
 * Solo el admin cambia tipos, sin confirmación por los días ya consumidos. Cambiar la unidad o la porción
 * cambia las calorías de sus variedades medidas por unidad: se avisa a quienes las tienen en una comida.
 */
export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const datos = res.locals.body as DatosTipoAlimento;
  const em = orm().em;
  const tipo = await em.findOneOrFail(TipoAlimento, id, { populate: ['alimentos'] });
  const cambiaElValor =
    (datos.unidadMedida !== undefined && datos.unidadMedida !== tipo.unidadMedida) ||
    (datos.porcionReferencia !== undefined && datos.porcionReferencia !== tipo.porcionReferencia);
  if (cambiaElValor) {
    const variedades = tipo.alimentos.getItems().map((a) => a.id);
    if (variedades.length) await em.nativeUpdate(AlimentoComida, { alimento: { $in: variedades } }, { alimentoModificado: true });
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
