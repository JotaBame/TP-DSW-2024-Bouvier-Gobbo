// CRUD de comidas, caso de uso "Usuario arma comida" y copiar una comida por su código.
// Cada usuario trabaja solo con sus propias comidas.
import type { Request, Response } from 'express';
import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { Confirmar, ParamId } from '../../shared/http/schemas-comunes.js';
import { generarCodigoCompartir } from '../../shared/db/codigo-compartir.js';
import { Alimento, UNIDADES_MAXIMAS_POR_COMIDA } from '../alimento/alimento.entity.js';
import { UnidadAlimento } from '../tipo-alimento/tipo-alimento.entity.js';
import { nutrienteCada100gDeComida } from '../calorias/calorias.js';
import { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import { diasConsumidos, pedirConfirmacion } from '../seguimiento/seguimiento.service.js';
import { Comida } from './comida.entity.js';
import { AlimentoComida } from './alimento-comida.entity.js';
import { clasificar, presentarComida, presentarComidaResumen, POPULATE_COMIDA } from './comida.presentar.js';
import type { DatosComida, FiltroComidas } from './comida.schemas.js';

/** Busca una comida del usuario. Si es de otro, responde 404 (no revela que existe). */
export async function buscarComidaPropia(em: EntityManager, id: number, idUsuario: number) {
  const comida = await em.findOne(Comida, { id, usuario: idUsuario }, { populate: POPULATE_COMIDA });
  if (!comida) throw noEncontrado('La comida');
  return comida;
}

export async function listar(_req: Request, res: Response) {
  const { nombre, vegana, vegetariana, nutriente } = res.locals.query as FiltroComidas;
  const comidas = await orm().em.find(
    Comida,
    { usuario: idUsuarioActual(res.locals), ...(nombre ? { nombre: { $like: `%${nombre.replace(/[\\%_]/g, '\\$&')}%` } } : {}) },
    { populate: POPULATE_COMIDA, orderBy: { nombre: 'asc' } },
  );

  // Los filtros miran los alimentos de cada comida. Una comida sin alimentos no es vegana ni vegetariana.
  const filtradas = comidas.filter((c) => {
    const { esVegana, esVegetariana } = clasificar(c);
    if (vegana && !esVegana) return false;
    if (vegetariana && !esVegetariana) return false;
    return true;
  });
  res.json({ datos: (nutriente ? conMasDelNutriente(filtradas, nutriente) : filtradas).map(presentarComidaResumen) });
}

/**
 * Filtro por nutriente: las comidas que lo tienen (más de 0), de las que más tienen cada 100 g de comida a las que menos.
 * Si empatan, quedan por nombre.
 */
function conMasDelNutriente(comidas: Comida[], nutriente: number) {
  return comidas
    .map((comida) => ({
      comida,
      cantidad: nutrienteCada100gDeComida(
        comida.alimentos.getItems().map((ac) => ({
          alimento: ac.alimento,
          cantidadAlimento: ac.cantidadAlimento,
          cantidadPor100g: ac.alimento.nutrientes.getItems().find((na) => na.nutriente.id === nutriente)?.cantidadPor100g ?? 0,
        })),
      ),
    }))
    .filter((c) => c.cantidad > 0)
    .sort((a, b) => b.cantidad - a.cantidad)
    .map((c) => c.comida);
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  res.json({ datos: presentarComida(await buscarComidaPropia(orm().em, id, idUsuarioActual(res.locals))) });
}

/** Deja los alimentos de la comida iguales a la lista recibida. */
async function sincronizarAlimentos(em: EntityManager, comida: Comida, lista: NonNullable<DatosComida['alimentos']>) {
  const pedidos = new Map(lista.map((a) => [a.alimentoId, a.cantidadAlimento]));
  const yaEstan = new Set(comida.alimentos.getItems().map((ac) => ac.alimento.id));
  // Los alimentos nuevos tienen que existir y estar activos (ellos y su tipo);
  // los que ya estaban pueden quedar aunque se hayan dado de baja (se le sugiere al usuario cambiarlos).
  const nuevos = [...pedidos.keys()].filter((id) => !yaEstan.has(id));
  const disponibles = await em.find(Alimento, { id: { $in: nuevos }, activo: true, tipoAlimento: { activo: true } }, { populate: ['tipoAlimento'] });
  if (disponibles.length !== nuevos.length) throw new ErrorHttp(400, 'Algún alimento de la lista no existe o fue dado de baja.');

  // Los alimentos que van por unidad (por ejemplo, huevos) tienen un tope por comida.
  const deLaComida = [...comida.alimentos.getItems().map((ac) => ac.alimento), ...disponibles];
  for (const alimento of deLaComida) {
    const cantidad = pedidos.get(alimento.id);
    if (alimento.tipoAlimento.unidadMedida === UnidadAlimento.UNIDAD && cantidad !== undefined && cantidad > UNIDADES_MAXIMAS_POR_COMIDA) {
      throw new ErrorHttp(400, `${alimento.tipoAlimento.nombre} va por unidad: una comida puede llevar hasta ${UNIDADES_MAXIMAS_POR_COMIDA}.`);
    }
  }

  for (const actual of comida.alimentos.getItems()) {
    const cantidadAlimento = pedidos.get(actual.alimento.id);
    if (cantidadAlimento === undefined) comida.alimentos.remove(actual);
    else actual.cantidadAlimento = cantidadAlimento;
  }
  for (const alimento of disponibles) {
    comida.alimentos.add(em.create(AlimentoComida, { comida, alimento, cantidadAlimento: pedidos.get(alimento.id)! }));
  }
}

export async function crear(_req: Request, res: Response) {
  const { alimentos = [], ...datos } = res.locals.body as DatosComida;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const comida = em.create(Comida, {
    nombre: datos.nombre!,
    descripcion: datos.descripcion!,
    usuario: idUsuario,
    codigoCompartir: await generarCodigoCompartir(em, Comida),
  });
  await sincronizarAlimentos(em, comida, alimentos);
  await em.flush();
  em.clear();
  res.status(201).json({ datos: presentarComida(await buscarComidaPropia(em, comida.id, idUsuario)) });
}

/**
 * Si cambian los alimentos de una comida que ya se marcó como consumida algún día,
 * las calorías y los nutrientes de esos días cambian: se pide confirmación antes.
 */
export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { confirmar } = res.locals.query as Confirmar;
  const { alimentos, ...datos } = res.locals.body as DatosComida;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const comida = await buscarComidaPropia(em, id, idUsuario);
  if (alimentos) {
    const dias = await diasConsumidos(em, { comida: id });
    pedirConfirmacion(dias, confirmar, `Ya marcaste esta comida como consumida ${dias} ${dias === 1 ? 'vez' : 'veces'}. Si cambiás sus alimentos, también cambian las calorías y los nutrientes de esos días.`);
  }
  em.assign(comida, datos);
  if (alimentos) await sincronizarAlimentos(em, comida, alimentos);
  await em.flush();
  em.clear();
  res.json({ datos: presentarComida(await buscarComidaPropia(em, id, idUsuario)) });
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

/** Hace una copia propia de una comida, con sus alimentos y cantidades, y un código nuevo. */
export async function copiarComida(em: EntityManager, original: Comida, idUsuario: number): Promise<Comida> {
  const copia = em.create(Comida, {
    nombre: original.nombre,
    descripcion: original.descripcion,
    usuario: idUsuario,
    codigoCompartir: await generarCodigoCompartir(em, Comida),
  });
  for (const ac of original.alimentos.getItems()) {
    em.create(AlimentoComida, { comida: copia, alimento: ac.alimento, cantidadAlimento: ac.cantidadAlimento });
  }
  return copia;
}

/** Cualquier usuario puede copiar cualquier comida con su código. */
export async function copiarPorCodigo(_req: Request, res: Response) {
  const { codigo } = res.locals.body as { codigo: string };
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const original = await em.findOne(Comida, { codigoCompartir: codigo }, { populate: ['alimentos'] });
  if (!original) throw new ErrorHttp(404, 'No hay ninguna comida con ese código.');
  const copia = await copiarComida(em, original, idUsuario);
  await em.flush();
  em.clear();
  res.status(201).json({ datos: presentarComida(await buscarComidaPropia(em, copia.id, idUsuario)) });
}
