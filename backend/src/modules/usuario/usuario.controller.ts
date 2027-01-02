// CRUD de usuarios (solo admins) y perfil propio (cualquier usuario logueado).
import type { Request, Response } from 'express';
import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp, noEncontrado } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import { Usuario } from './usuario.entity.js';
import { HistorialPesoUsuario } from './historial-peso-usuario.entity.js';
import { crearUsuario, pesoActual, registrarPeso } from './usuario.service.js';
import { presentarUsuario } from './usuario.presentar.js';
import { Dieta } from '../dieta/dieta.entity.js';
import type { DatosCrearUsuario, DatosModificarPeso } from './usuario.schemas.js';
import type { RespuestaPeso } from './usuario.docs.js';

type DatosUsuario = Partial<Omit<DatosCrearUsuario, 'contraseña'>>;

/** Usuario presentado con su peso actual. */
async function presentar(em: EntityManager, usuario: Usuario) {
  return presentarUsuario(usuario, await pesoActual(em, usuario.id));
}

/** Aplica los cambios: el peso no se pisa, se agrega al historial con la fecha de hoy. */
function aplicarCambios(em: EntityManager, usuario: Usuario, datos: DatosUsuario, hoy: string) {
  const { peso, ...resto } = datos;
  em.assign(usuario, resto);
  if (peso !== undefined) registrarPeso(em, usuario, peso, hoy);
}

export async function listar(_req: Request, res: Response) {
  const { esAdmin } = res.locals.query as { esAdmin?: boolean };
  const em = orm().em;
  const usuarios = await em.find(Usuario, esAdmin === undefined ? {} : { esAdmin }, { orderBy: { apellido: 'asc', nombres: 'asc' } });
  res.json({ datos: await Promise.all(usuarios.map((u) => presentar(em, u))) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const em = orm().em;
  res.json({ datos: await presentar(em, await em.findOneOrFail(Usuario, id)) });
}

export async function crear(_req: Request, res: Response) {
  const usuario = await crearUsuario(res.locals.body as DatosCrearUsuario, hoyIso(zonaHorariaDe(res.locals)));
  res.status(201).json({ datos: await presentar(orm().em, usuario) });
}

/** Sirve para PUT (todo) y PATCH (parte): el schema de la ruta decide qué campos llegan. */
export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const datos = res.locals.body as DatosUsuario;
  const em = orm().em;
  const usuario = await em.findOneOrFail(Usuario, id);
  if (id === idUsuarioActual(res.locals) && datos.esAdmin === false) {
    throw new ErrorHttp(400, 'No podés quitarte el permiso de admin a vos mismo.');
  }
  aplicarCambios(em, usuario, datos, hoyIso(zonaHorariaDe(res.locals)));
  await em.flush();
  res.json({ datos: await presentar(em, usuario) });
}

export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  if (id === idUsuarioActual(res.locals)) throw new ErrorHttp(400, 'No podés borrar tu propia cuenta de admin.');
  const usuario = await orm().em.findOneOrFail(Usuario, id);
  // Primero se suelta la dieta que sigue y se borran sus dietas (se llevan sus ComidaDieta y seguimientos),
  // porque las ComidaDieta apuntan a comidas; después el usuario, que se lleva sus comidas y su historial de peso.
  await orm().em.transactional(async (em) => {
    await em.nativeUpdate(Usuario, { id: usuario.id }, { dietaActual: null });
    await em.nativeDelete(Dieta, { usuario: id });
    await em.nativeDelete(Usuario, { id: usuario.id });
  });
  res.status(204).end();
}

export async function verPerfil(_req: Request, res: Response) {
  const em = orm().em;
  res.json({ datos: await presentar(em, await em.findOneOrFail(Usuario, idUsuarioActual(res.locals))) });
}

export async function modificarPerfil(_req: Request, res: Response) {
  const em = orm().em;
  const usuario = await em.findOneOrFail(Usuario, idUsuarioActual(res.locals));
  aplicarCambios(em, usuario, res.locals.body as DatosUsuario, hoyIso(zonaHorariaDe(res.locals)));
  await em.flush();
  res.json({ datos: await presentar(em, usuario) });
}

/** historialPesoUsuario del usuario logueado, del más nuevo al más viejo. */
export async function verHistorialPeso(_req: Request, res: Response) {
  const historial = await orm().em.find(
    HistorialPesoUsuario,
    { usuario: idUsuarioActual(res.locals) },
    { orderBy: { fecha: 'desc', id: 'desc' } },
  );
  res.json({ datos: historial.map(({ id, fecha, peso }): RespuestaPeso => ({ id, fecha, peso })) });
}

/** Busca una entrada del historial del usuario logueado. Si es de otro, responde 404 (no revela que existe). */
async function buscarPesoPropio(em: EntityManager, id: number, idUsuario: number) {
  const entrada = await em.findOne(HistorialPesoUsuario, { id, usuario: idUsuario });
  if (!entrada) throw noEncontrado('Ese peso');
  return entrada;
}

/** Cambia el peso o la fecha de una entrada del historial propio. La fecha no puede ser posterior a hoy. */
export async function modificarPeso(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const { peso, fecha } = res.locals.body as DatosModificarPeso;
  const em = orm().em;
  const entrada = await buscarPesoPropio(em, id, idUsuarioActual(res.locals));
  if (fecha !== undefined && fecha > hoyIso(zonaHorariaDe(res.locals))) throw new ErrorHttp(400, 'La fecha no puede ser posterior a hoy.');
  em.assign(entrada, { ...(peso !== undefined && { peso }), ...(fecha !== undefined && { fecha }) });
  await em.flush();
  res.json({ datos: { id: entrada.id, fecha: entrada.fecha, peso: entrada.peso } satisfies RespuestaPeso });
}

/** Borra una entrada del historial propio. El último peso que queda no se borra: el perfil y las calorías lo necesitan. */
export async function eliminarPeso(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const idUsuario = idUsuarioActual(res.locals);
  const em = orm().em;
  const entrada = await buscarPesoPropio(em, id, idUsuario);
  if ((await em.count(HistorialPesoUsuario, { usuario: idUsuario })) === 1) {
    throw new ErrorHttp(409, 'Es el único peso que tenés cargado, así que no se puede borrar. Podés cambiarlo.');
  }
  em.remove(entrada);
  await em.flush();
  res.status(204).end();
}
