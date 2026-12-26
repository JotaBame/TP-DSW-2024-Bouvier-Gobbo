// CRUD de dietas, caso de uso "Usuario arma dieta", "Usuario consulta dieta semanal",
// seguir una dieta (dieta_actual) y copiar una dieta por su código.
import type { Request, Response } from 'express';
import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { Confirmar, ParamId } from '../../shared/http/schemas-comunes.js';
import { generarCodigoCompartir } from '../../shared/db/codigo-compartir.js';
import { hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import { Comida } from '../comida/comida.entity.js';
import { copiarComida } from '../comida/comida.controller.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { diasConsumidos, pedirConfirmacion, prepararSeguimientos, quitarPendientesDeHoy } from '../seguimiento/seguimiento.service.js';
import { Dieta } from './dieta.entity.js';
import { ComidaDieta, DIAS_EN_ORDEN, type DiaSemana } from './comida-dieta.entity.js';
import { idDietaSeguida, kcalDiariasDeDieta, POPULATE_DIETA } from './dieta.service.js';
import { presentarDieta, presentarDietaResumen } from './dieta.presentar.js';
import type { DatosDieta } from './dieta.schemas.js';

/** "Hoy" para el usuario que hace el pedido, en la zona horaria de su navegador. */
const hoyDe = (res: Response) => hoyIso(zonaHorariaDe(res.locals));

async function buscarDietaPropia(em: EntityManager, id: number, idUsuario: number) {
  const dieta = await em.findOne(Dieta, { id, usuario: idUsuario }, { populate: POPULATE_DIETA });
  if (!dieta) throw noEncontrado('La dieta');
  return dieta;
}

/** La dieta con su semana, sus kcalDiarias y sus avisos. */
async function respuestaDieta(em: EntityManager, dieta: Dieta, idUsuario: number, hoy: string, dia?: DiaSemana) {
  return presentarDieta(dieta, await idDietaSeguida(em, idUsuario), await kcalDiariasDeDieta(em, dieta, hoy), dia);
}

export async function listar(_req: Request, res: Response) {
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const dietas = await em.find(Dieta, { usuario: idUsuario }, { populate: ['comidas'], orderBy: { fechaCreacion: 'desc', id: 'desc' } });
  const seguida = await idDietaSeguida(em, idUsuario);
  res.json({ datos: dietas.map((d) => presentarDietaResumen(d, seguida)) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { dia } = res.locals.query as { dia?: DiaSemana };
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  res.json({ datos: await respuestaDieta(em, await buscarDietaPropia(em, id, idUsuario), idUsuario, hoyDe(res), dia) });
}

/** Caso de uso "Usuario consulta dieta semanal": la dieta que sigue, o null si no sigue ninguna. */
export async function obtenerSeguida(_req: Request, res: Response) {
  const { dia } = res.locals.query as { dia?: DiaSemana };
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const id = await idDietaSeguida(em, idUsuario);
  res.json({ datos: id ? await respuestaDieta(em, await buscarDietaPropia(em, id, idUsuario), idUsuario, hoyDe(res), dia) : null });
}

/**
 * Seguir una dieta. Antes se deja al día el seguimiento de la anterior; después se borran sus pendientes de hoy
 * (los cumplidos se quedan) y se crean los de la nueva.
 */
export async function seguir(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const hoy = hoyDe(res);
  const dieta = await buscarDietaPropia(em, id, idUsuario);
  await cambiarDietaSeguida(em, idUsuario, dieta, hoy);
  res.json({ datos: await respuestaDieta(em, dieta, idUsuario, hoy) });
}

/** Dejar de seguir dieta: se borran los pendientes de hoy de la que seguía (los cumplidos se quedan). */
export async function dejarDeSeguir(_req: Request, res: Response) {
  const em = orm().em;
  await cambiarDietaSeguida(em, idUsuarioActual(res.locals), null, hoyDe(res));
  res.status(204).end();
}

async function cambiarDietaSeguida(em: EntityManager, idUsuario: number, nueva: Dieta | null, hoy: string) {
  await prepararSeguimientos(em, idUsuario, hoy);
  const usuario = await em.findOneOrFail(Usuario, idUsuario);
  const anterior = usuario.dietaActual?.id ?? null;
  if (anterior === (nueva?.id ?? null)) return;
  if (anterior) await quitarPendientesDeHoy(em, { dieta: anterior }, hoy);
  usuario.dietaActual = nueva;
  await em.flush();
  if (nueva) await prepararSeguimientos(em, idUsuario, hoy);
}

/**
 * Deja el calendario de la dieta igual a la lista recibida.
 * Las ComidaDieta que ya existían (vienen con id) se actualizan, las nuevas se crean y las que faltan se borran.
 * diaSemana "todos" crea la misma comida en los 7 días.
 * Devuelve las ComidaDieta que cambiaron o se borran, y las que cambiaron de comida o se borran (esas alteran días ya consumidos).
 */
function planificarCambios(dieta: Dieta, lista: NonNullable<DatosDieta['comidas']>) {
  const actuales = new Map(dieta.comidas.getItems().map((cd) => [cd.id, cd]));
  const conservados = new Set<number>();
  const cambiadas: ComidaDieta[] = [];
  const alteranElPasado: number[] = [];
  for (const item of lista) {
    if (item.id === undefined) continue;
    const existente = actuales.get(item.id);
    if (!existente) throw new ErrorHttp(400, 'Una de las comidas de la dieta ya no existe. Recargá la página y volvé a intentar.');
    if (item.diaSemana === 'todos') throw new ErrorHttp(400, 'Para repetir una comida todos los días, agregala de nuevo eligiendo "Todos los días".');
    conservados.add(item.id);
    const cambiaComida = existente.comida.id !== item.comidaId;
    if (cambiaComida) alteranElPasado.push(existente.id);
    if (cambiaComida || existente.diaSemana !== item.diaSemana || existente.horario !== item.horario) cambiadas.push(existente);
  }
  const borradas = [...actuales.values()].filter((cd) => !conservados.has(cd.id));
  return { cambiadas: [...cambiadas, ...borradas], alteranElPasado: [...alteranElPasado, ...borradas.map((cd) => cd.id)], borradas };
}

async function sincronizarComidas(em: EntityManager, dieta: Dieta, lista: NonNullable<DatosDieta['comidas']>, idUsuario: number, borradas: ComidaDieta[]) {
  const idsComidas = [...new Set(lista.map((c) => c.comidaId))];
  const propias = await em.find(Comida, { id: { $in: idsComidas }, usuario: idUsuario });
  if (propias.length !== idsComidas.length) throw new ErrorHttp(400, 'Alguna comida de la lista no existe o no es tuya.');

  const actuales = new Map(dieta.comidas.getItems().map((cd) => [cd.id, cd]));
  for (const item of lista) {
    if (item.id !== undefined) {
      em.assign(actuales.get(item.id)!, { comida: item.comidaId, diaSemana: item.diaSemana as DiaSemana, horario: item.horario });
      continue;
    }
    const dias = item.diaSemana === 'todos' ? DIAS_EN_ORDEN : [item.diaSemana];
    for (const diaSemana of dias) {
      dieta.comidas.add(em.create(ComidaDieta, { dieta, comida: item.comidaId, diaSemana, horario: item.horario }));
    }
  }
  for (const cd of borradas) dieta.comidas.remove(cd);
}

export async function crear(_req: Request, res: Response) {
  const { comidas = [], ...datos } = res.locals.body as DatosDieta;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const hoy = hoyDe(res);
  const dieta = em.create(Dieta, {
    pesoObjetivo: datos.pesoObjetivo!,
    objetivoDieta: datos.objetivoDieta!,
    duracionEnDias: datos.duracionEnDias ?? null,
    usuario: idUsuario,
    // El día de hoy en la zona horaria del usuario.
    fechaCreacion: hoy,
    codigoCompartir: await generarCodigoCompartir(em, Dieta),
  });
  await sincronizarComidas(em, dieta, comidas, idUsuario, []);
  await em.flush();
  em.clear();
  res.status(201).json({ datos: await respuestaDieta(em, await buscarDietaPropia(em, dieta.id, idUsuario), idUsuario, hoy) });
}

/**
 * Si se saca de la dieta (o se cambia por otra) una comida que ya se marcó como consumida algún día,
 * esos días cambian: se pide confirmación antes. Los pendientes de hoy de lo que cambió se rehacen.
 */
export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { confirmar } = res.locals.query as Confirmar;
  const { comidas, ...datos } = res.locals.body as DatosDieta;
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const hoy = hoyDe(res);
  const dieta = await buscarDietaPropia(em, id, idUsuario);

  if (comidas) {
    const { cambiadas, alteranElPasado, borradas } = planificarCambios(dieta, comidas);
    if (alteranElPasado.length) {
      const dias = await diasConsumidos(em, { id: { $in: alteranElPasado } });
      pedirConfirmacion(dias, confirmar, `Hay comidas que ya marcaste como consumidas (${dias} en total) y que vas a sacar o cambiar. Si guardás, esos días cambian o se borran.`);
    }
    if (cambiadas.length) await quitarPendientesDeHoy(em, { id: { $in: cambiadas.map((cd) => cd.id) } }, hoy);
    await sincronizarComidas(em, dieta, comidas, idUsuario, borradas);
  }
  em.assign(dieta, datos);
  await em.flush();
  em.clear();
  if ((await idDietaSeguida(em, idUsuario)) === id) await prepararSeguimientos(em, idUsuario, hoy);
  res.json({ datos: await respuestaDieta(em, await buscarDietaPropia(em, id, idUsuario), idUsuario, hoy) });
}

/** Borrar una dieta borra también sus seguimientos (los cumplidos incluidos): si tiene alguno, se pide confirmación. */
export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { confirmar } = res.locals.query as Confirmar;
  const em = orm().em;
  const dieta = await buscarDietaPropia(em, id, idUsuarioActual(res.locals));
  const dias = await diasConsumidos(em, { dieta: id });
  pedirConfirmacion(dias, confirmar, `Esta dieta tiene comidas que ya marcaste como consumidas (${dias} en total). Si la borrás, se borran también esos registros.`);
  await em.remove(dieta).flush();
  res.status(204).end();
}

/** Cualquier usuario puede copiar cualquier dieta con su código: se copian también sus comidas, como comidas propias. */
export async function copiarPorCodigo(_req: Request, res: Response) {
  const { codigo } = res.locals.body as { codigo: string };
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const hoy = hoyDe(res);
  const original = await em.findOne(Dieta, { codigoCompartir: codigo }, { populate: ['comidas.comida.alimentos'] });
  if (!original) throw new ErrorHttp(404, 'No hay ninguna dieta con ese código.');

  const copias = new Map<number, Comida>();
  for (const cd of original.comidas.getItems()) {
    if (!copias.has(cd.comida.id)) copias.set(cd.comida.id, await copiarComida(em, cd.comida, idUsuario));
  }
  const dieta = em.create(Dieta, {
    pesoObjetivo: original.pesoObjetivo,
    objetivoDieta: original.objetivoDieta,
    duracionEnDias: original.duracionEnDias,
    usuario: idUsuario,
    fechaCreacion: hoy,
    codigoCompartir: await generarCodigoCompartir(em, Dieta),
  });
  for (const cd of original.comidas.getItems()) {
    em.create(ComidaDieta, { dieta, comida: copias.get(cd.comida.id)!, diaSemana: cd.diaSemana, horario: cd.horario });
  }
  await em.flush();
  em.clear();
  res.status(201).json({ datos: await respuestaDieta(em, await buscarDietaPropia(em, dieta.id, idUsuario), idUsuario, hoy) });
}
