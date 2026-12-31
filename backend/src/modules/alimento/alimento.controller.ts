// CRUD de alimentos (las variedades de un TipoAlimento): CRUD dependiente de TipoAlimento y de Nutriente.
// Alta, cambio y baja: solo admins (casos de uso "Admin añade alimento" y "Admin elimina alimento").
// Listado con filtros y detalle: cualquier usuario logueado.
import type { Request, Response } from 'express';
import type { EntityManager, FilterQuery } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { sinActivoSiNoEsAdmin } from '../../shared/http/solo-admin.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { Nutriente } from '../nutriente/nutriente.entity.js';
import { TipoAlimento } from '../tipo-alimento/tipo-alimento.entity.js';
import { AlimentoComida } from '../comida/alimento-comida.entity.js';
import { Alimento } from './alimento.entity.js';
import { NutrienteAlimento } from './nutriente-alimento.entity.js';
import { presentarAlimento, presentarAlimentoResumen } from './alimento.presentar.js';
import type { DatosAlimento, FiltroAlimentos } from './alimento.schemas.js';

/** Para no listar miles de alimentos: hay que buscar al menos esta cantidad de letras, o elegir un tipo. */
export const LETRAS_MINIMAS_BUSQUEDA = 2;
/** Como mucho se devuelven estos alimentos por búsqueda; "hayMas" avisa si quedaron afuera. */
export const LIMITE_RESULTADOS = 50;

/** Escapa % y _ para que se busquen como texto y no como comodines de LIKE. */
const comoTexto = (s: string) => `%${s.replace(/[\\%_]/g, '\\$&')}%`;

export async function listar(_req: Request, res: Response) {
  const filtro = res.locals.query as FiltroAlimentos;
  const esAdmin = res.locals.usuario?.esAdmin === true;
  // Sin un texto de búsqueda (o un tipo elegido) no se lista nada: son miles de alimentos.
  if ((filtro.nombre ?? '').length < LETRAS_MINIMAS_BUSQUEDA && !filtro.tipoAlimento) {
    res.json({ datos: [], hayMas: false });
    return;
  }
  const where: FilterQuery<Alimento> = {};
  const tipo: FilterQuery<TipoAlimento> = {};
  if (!(esAdmin && filtro.incluirInactivos)) {
    where.activo = true;
    tipo.activo = true;
  }
  if (filtro.tipoAlimento) tipo.id = filtro.tipoAlimento;
  if (filtro.vegano) tipo.esVegano = true;
  if (filtro.vegetariano) tipo.esVegetariano = true;
  if (filtro.nombre) where.$or = [{ variedad: { $like: comoTexto(filtro.nombre) } }, { tipoAlimento: { nombre: { $like: comoTexto(filtro.nombre) } } }];
  if (Object.keys(tipo).length) where.tipoAlimento = tipo;
  // Se pide uno más que el límite para saber si quedaron alimentos afuera.
  const encontrados = filtro.nutriente
    ? await conMasDelNutriente(orm().em, filtro.nutriente, where, LIMITE_RESULTADOS + 1)
    : await orm().em.find(Alimento, where, {
        populate: ['tipoAlimento'],
        orderBy: { tipoAlimento: { nombre: 'asc' }, variedad: 'asc' },
        limit: LIMITE_RESULTADOS + 1,
      });
  const alimentos = encontrados.slice(0, LIMITE_RESULTADOS);
  res.json({
    datos: alimentos.map((a) => sinActivoSiNoEsAdmin(presentarAlimentoResumen(a), esAdmin)),
    hayMas: encontrados.length > LIMITE_RESULTADOS,
  });
}

/**
 * Filtro por nutriente: los alimentos que cumplen los demás filtros y tienen ese nutriente (más de 0),
 * ordenados de los que más tienen a los que menos, comparando la cantidad cada 100 g.
 */
async function conMasDelNutriente(em: EntityManager, nutriente: number, alimento: FilterQuery<Alimento>, limite: number) {
  const filas = await em.find(
    NutrienteAlimento,
    { nutriente, cantidadPor100g: { $gt: 0 }, alimento },
    {
      populate: ['alimento.tipoAlimento'],
      orderBy: { cantidadPor100g: 'desc', alimento: { tipoAlimento: { nombre: 'asc' }, variedad: 'asc' } },
      limit: limite,
    },
  );
  return filas.map((f) => f.alimento);
}

async function buscarConNutrientes(em: EntityManager, id: number) {
  return em.findOneOrFail(Alimento, id, { populate: ['tipoAlimento', 'nutrientes.nutriente'] });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const esAdmin = res.locals.usuario?.esAdmin === true;
  const alimento = await buscarConNutrientes(orm().em, id);
  // La ficha de un alimento dado de baja (o de un tipo dado de baja) la ve solo el admin.
  if (!esAdmin && !(alimento.activo && alimento.tipoAlimento.activo)) throw noEncontrado('El alimento');
  res.json({ datos: sinActivoSiNoEsAdmin(presentarAlimento(alimento), esAdmin) });
}

/**
 * Deja los nutrientes del alimento iguales a la lista recibida:
 * actualiza los que siguen, agrega los nuevos y saca los que ya no están.
 */
async function sincronizarNutrientes(em: EntityManager, alimento: Alimento, lista: NonNullable<DatosAlimento['nutrientes']>) {
  const pedidos = new Map(lista.map((n) => [n.nutrienteId, n.cantidadPor100g]));
  const existentes = await em.find(Nutriente, { id: { $in: [...pedidos.keys()] } });
  if (existentes.length !== pedidos.size) throw new ErrorHttp(400, 'Algún nutriente de la lista no existe.');

  for (const actual of alimento.nutrientes.getItems()) {
    const cantidad = pedidos.get(actual.nutriente.id);
    if (cantidad === undefined) alimento.nutrientes.remove(actual);
    else {
      actual.cantidadPor100g = cantidad;
      pedidos.delete(actual.nutriente.id);
    }
  }
  for (const [nutrienteId, cantidadPor100g] of pedidos) {
    alimento.nutrientes.add(em.create(NutrienteAlimento, { alimento, nutriente: nutrienteId, cantidadPor100g }));
  }
}

/** El tipo tiene que existir y estar activo para cargarle una variedad. */
async function buscarTipoActivo(em: EntityManager, id: number) {
  const tipo = await em.findOneOrFail(TipoAlimento, id);
  if (!tipo.activo) throw new ErrorHttp(400, 'Ese tipo de alimento está dado de baja. Reactivalo primero.');
  return tipo;
}

export async function crear(_req: Request, res: Response) {
  const { nutrientes = [], tipoAlimentoId, ...datos } = res.locals.body as DatosAlimento;
  const em = orm().em;
  const tipoAlimento = await buscarTipoActivo(em, tipoAlimentoId!);
  const alimento = em.create(Alimento, { variedad: datos.variedad!, kcalPor100g: datos.kcalPor100g!, tipoAlimento });
  await sincronizarNutrientes(em, alimento, nutrientes);
  await em.flush();
  res.status(201).json({ datos: presentarAlimento(await buscarConNutrientes(em, alimento.id)) });
}

/** Si la lista recibida trae otros nutrientes, u otras cantidades, que los que tiene el alimento. */
function cambianLosNutrientes(alimento: Alimento, lista: NonNullable<DatosAlimento['nutrientes']>) {
  const actuales = new Map(alimento.nutrientes.getItems().map((na) => [na.nutriente.id, na.cantidadPor100g]));
  return lista.length !== actuales.size || lista.some((n) => actuales.get(n.nutrienteId) !== n.cantidadPor100g);
}

/**
 * Solo el admin cambia alimentos, y no se le pide confirmación por los días ya consumidos.
 * Si cambia el valor nutricional, se avisa a quienes lo tienen en una comida (alimentoModificado).
 */
export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { nutrientes, tipoAlimentoId, ...datos } = res.locals.body as DatosAlimento;
  const em = orm().em;
  const alimento = await buscarConNutrientes(em, id);

  const cambiaElValor =
    (datos.kcalPor100g !== undefined && datos.kcalPor100g !== alimento.kcalPor100g) ||
    (nutrientes !== undefined && cambianLosNutrientes(alimento, nutrientes)) ||
    (tipoAlimentoId !== undefined && tipoAlimentoId !== alimento.tipoAlimento.id);

  if (tipoAlimentoId !== undefined) alimento.tipoAlimento = await buscarTipoActivo(em, tipoAlimentoId);
  em.assign(alimento, datos);
  if (nutrientes) await sincronizarNutrientes(em, alimento, nutrientes);
  if (cambiaElValor) await em.nativeUpdate(AlimentoComida, { alimento: id }, { alimentoModificado: true });
  await em.flush();
  em.clear();
  res.json({ datos: presentarAlimento(await buscarConNutrientes(em, id)) });
}

/**
 * Caso de uso "Admin elimina alimento".
 * Si alguna comida lo usa, se da de baja: deja de aparecer para comidas nuevas
 * y se notifica a usuarios que lo hayan utilizado con un cartel en esas comidas. Si nadie lo usa, se borra.
 */
export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const alimento = await em.findOneOrFail(Alimento, id, { populate: ['tipoAlimento'] });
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

/** Vuelve a activar un alimento dado de baja. Su tipo tiene que estar activo. */
export async function reactivar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const alimento = await em.findOneOrFail(Alimento, id, { populate: ['tipoAlimento'] });
  if (!alimento.tipoAlimento.activo) throw new ErrorHttp(400, 'Su tipo de alimento está dado de baja. Reactivá el tipo primero.');
  alimento.activo = true;
  await em.flush();
  res.json({ datos: presentarAlimentoResumen(alimento) });
}
