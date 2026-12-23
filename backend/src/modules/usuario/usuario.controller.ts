// CRUD de usuarios (solo admins) y perfil propio (cualquier usuario logueado).
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import type { ParamId } from '../../shared/http/schemas-comunes.js';
import { Rol, Usuario } from './usuario.entity.js';
import { crearUsuario } from './usuario.service.js';
import { presentarUsuario } from './usuario.presentar.js';
import { Dieta } from '../dieta/dieta.entity.js';
import { caloriasDiariasDe } from '../dieta/dieta.service.js';
import { hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';
import type { DatosCrearUsuario } from './usuario.schemas.js';

export async function listar(_req: Request, res: Response) {
  const { rol } = res.locals.query as { rol?: Rol };
  const usuarios = await orm().em.find(Usuario, rol ? { rol } : {}, { orderBy: { apellido: 'asc', nombres: 'asc' } });
  res.json({ datos: usuarios.map(presentarUsuario) });
}

export async function obtener(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  res.json({ datos: presentarUsuario(await orm().em.findOneOrFail(Usuario, id)) });
}

export async function crear(_req: Request, res: Response) {
  const usuario = await crearUsuario(res.locals.body as DatosCrearUsuario);
  res.status(201).json({ datos: presentarUsuario(usuario) });
}

/** Sirve para PUT (todo) y PATCH (parte): el schema de la ruta decide qué campos llegan. */
export async function modificar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  const datos = res.locals.body as Partial<Usuario>;
  const em = orm().em;
  const usuario = await em.findOneOrFail(Usuario, id);
  if (id === idUsuarioActual(res.locals) && datos.rol && datos.rol !== Rol.ADMIN) {
    throw new ErrorHttp(400, 'No podés quitarte el rol de admin a vos mismo.');
  }
  em.assign(usuario, datos);
  await em.flush();
  res.json({ datos: presentarUsuario(usuario) });
}

export async function eliminar(_req: Request, res: Response) {
  const { id } = res.locals.params as ParamId;
  if (id === idUsuarioActual(res.locals)) throw new ErrorHttp(400, 'No podés borrar tu propia cuenta de admin.');
  const usuario = await orm().em.findOneOrFail(Usuario, id);
  // Primero sus dietas (se llevan sus ComidaDieta), porque las ComidaDieta
  // apuntan a comidas; después el usuario, que se lleva sus comidas.
  await orm().em.transactional(async (em) => {
    await em.nativeDelete(Dieta, { usuario: id });
    await em.nativeDelete(Usuario, { id: usuario.id });
  });
  res.status(204).end();
}

export async function verPerfil(_req: Request, res: Response) {
  const em = orm().em;
  const idUsuario = idUsuarioActual(res.locals);
  const usuario = await em.findOneOrFail(Usuario, idUsuario);
  res.json({ datos: { ...presentarUsuario(usuario), caloriasDiarias: await caloriasDiariasDe(em, idUsuario, hoyIso(zonaHorariaDe(res.locals))) } });
}

export async function modificarPerfil(_req: Request, res: Response) {
  const em = orm().em;
  const usuario = await em.findOneOrFail(Usuario, idUsuarioActual(res.locals));
  em.assign(usuario, res.locals.body as Partial<Usuario>);
  await em.flush();
  res.json({ datos: presentarUsuario(usuario) });
}
