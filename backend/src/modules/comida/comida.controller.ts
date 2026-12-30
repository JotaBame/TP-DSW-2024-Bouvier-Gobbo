// CRUD de comidas, caso de uso "Usuario arma comida" y copiar una comida por su código.
// Cada usuario trabaja solo con sus propias comidas.
import type { Request, Response } from 'express';
import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { Confirmar, ParamId } from '../../shared/http/schemas-comunes.js';
import { type ComidaEnCodigo, leerCodigoDeComida } from '../../shared/codigo-compartir.js';
import { Alimento, UNIDADES_MAXIMAS_POR_COMIDA } from '../alimento/alimento.entity.js';
import { UnidadAlimento } from '../tipo-alimento/tipo-alimento.entity.js';
import { nutrienteCada100gDeComida } from '../calorias/calorias.js';
import { ComidaDieta } from '../dieta/comida-dieta.entity.js';
import { diasConsumidos, pedirConfirmacion } from '../seguimiento/seguimiento.service.js';
import { Comida } from './comida.entity.js';
import { AlimentoComida } from './alimento-comida.entity.js';
import { clasificar, presentarComida, presentarComidaResumen, POPULATE_COMIDA } from './comida.presentar.js';
import type { DatosComida, FiltroComidas } from './comida.schemas.js';

/** Comidas con un alimento que el admin cambió y que el usuario todavía no vio. */
const tieneAlimentosModificados = (c: Comida) => c.alimentos.getItems().some((ac) => ac.alimentoModificado);

/** El resumen de la comida, con el aviso de alimentos modificados. */
const resumenConAvisos = (c: Comida) => ({ ...presentarComidaResumen(c), tieneAlimentosModificados: tieneAlimentosModificados(c) });

/** El detalle de la comida, marcando en cada alimento si el admin lo cambió desde la última vez que la abrió. */
function detalleConAvisos(c: Comida) {
  const modificados = new Set(c.alimentos.getItems().filter((ac) => ac.alimentoModificado).map((ac) => ac.alimento.id));
  const detalle = presentarComida(c);
  return {
    ...detalle,
    tieneAlimentosModificados: modificados.size > 0,
    alimentos: detalle.alimentos.map((a) => ({ ...a, alimentoModificado: modificados.has(a.alimentoId) })),
  };
}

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
  res.json({ datos: (nutriente ? conMasDelNutriente(filtradas, nutriente) : filtradas).map(resumenConAvisos) });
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
  const em = orm().em;
  const comida = await buscarComidaPropia(em, id, idUsuarioActual(res.locals));
  const datos = detalleConAvisos(comida);
  // Al abrir la comida, el usuario ya vio el aviso: se limpia.
  if (datos.tieneAlimentosModificados) await em.nativeUpdate(AlimentoComida, { comida: id, alimentoModificado: true }, { alimentoModificado: false });
  res.json({ datos });
}

/**
 * Aviso para la barra de comidas o dietas: cuántos alimentos de sus comidas cambió el admin
 * y en qué comidas están. Deja de contar una comida cuando el usuario la abre.
 */
export async function avisos(_req: Request, res: Response) {
  const filas = await orm().em.find(
    AlimentoComida,
    { alimentoModificado: true, comida: { usuario: idUsuarioActual(res.locals) } },
    { populate: ['comida'], orderBy: { comida: { nombre: 'asc' } } },
  );
  const comidas = new Map(filas.map((f) => [f.comida.id, { id: f.comida.id, nombre: f.comida.nombre }]));
  res.json({ datos: { alimentosModificados: new Set(filas.map((f) => f.alimento.id)).size, comidas: [...comidas.values()] } });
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
  });
  await sincronizarAlimentos(em, comida, alimentos);
  await em.flush();
  em.clear();
  res.status(201).json({ datos: detalleConAvisos(await buscarComidaPropia(em, comida.id, idUsuario)) });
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
  res.json({ datos: detalleConAvisos(await buscarComidaPropia(em, id, idUsuario)) });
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

/**
 * Arma una comida propia con lo que trae un código. Un alimento dado de baja se copia igual (sigue en la comida);
 * uno que ya no existe queda afuera y se cuenta en "faltantes". Si no queda ninguno, no se arma (comida null).
 */
export async function crearComidaDesdeCodigo(em: EntityManager, contenido: ComidaEnCodigo, idUsuario: number) {
  const ids = [...new Set(contenido.a.map(([id]) => id))];
  const existentes = new Map((await em.find(Alimento, { id: { $in: ids } })).map((a) => [a.id, a]));
  const alimentos = contenido.a.filter(([id]) => existentes.has(id));
  const faltantes = contenido.a.length - alimentos.length;
  if (!alimentos.length) return { comida: null, faltantes };
  const comida = em.create(Comida, { nombre: contenido.n, descripcion: contenido.d, usuario: idUsuario });
  const yaPuestos = new Set<number>();
  for (const [id, cantidadAlimento] of alimentos) {
    if (yaPuestos.has(id)) continue;
    yaPuestos.add(id);
    em.create(AlimentoComida, { comida, alimento: existentes.get(id)!, cantidadAlimento });
  }
  return { comida, faltantes };
}

/** Aviso para cuando un código trae alimentos que el admin ya borró. */
export const avisoFaltantes = (faltantes: number) =>
  faltantes > 0 ? `${faltantes} ${faltantes === 1 ? 'alimento ya no existe y no se copió' : 'alimentos ya no existen y no se copiaron'}.` : undefined;

/** Cualquier usuario puede importar una comida con su código, aunque la original ya no exista. */
export async function copiarPorCodigo(_req: Request, res: Response) {
  const { codigo } = res.locals.body as { codigo: string };
  const contenido = leerCodigoDeComida(codigo);
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const { comida, faltantes } = await crearComidaDesdeCodigo(em, contenido, idUsuario);
  if (!comida) throw new ErrorHttp(400, 'Los alimentos de esa comida ya no existen, así que no se puede copiar.');
  await em.flush();
  em.clear();
  res.status(201).json({ datos: detalleConAvisos(await buscarComidaPropia(em, comida.id, idUsuario)), mensaje: avisoFaltantes(faltantes) });
}
