// Registro, login y datos de la sesión.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { firmarToken } from '../../shared/auth/token.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import { Usuario } from '../usuario/usuario.entity.js';
import { compararContraseña, crearUsuario, hashearContraseña, pesoActual } from '../usuario/usuario.service.js';
import { presentarUsuario } from '../usuario/usuario.presentar.js';
import type { DatosRegistro } from '../usuario/usuario.schemas.js';
import type { RespuestaSesion } from './auth.docs.js';
import { hoyIso } from '../../shared/fechas.js';
import { zonaHorariaDe } from '../../shared/http/zona-horaria.js';

/** Respuesta de registro y login: el token y los datos del usuario. */
async function sesion(usuario: Usuario): Promise<RespuestaSesion> {
  return {
    token: firmarToken({ idUsuario: usuario.id, esAdmin: usuario.esAdmin }),
    usuario: presentarUsuario(usuario, await pesoActual(orm().em, usuario.id)),
  };
}

export async function registrar(_req: Request, res: Response) {
  const datos = res.locals.body as DatosRegistro;
  // Por el registro público solo se crean usuarios comunes, nunca admins.
  const usuario = await crearUsuario({ ...datos, esAdmin: false }, hoyIso(zonaHorariaDe(res.locals)));
  res.status(201).json({ datos: await sesion(usuario) });
}

export async function iniciarSesion(_req: Request, res: Response) {
  const { email, contraseña } = res.locals.body as { email: string; contraseña: string };
  const usuario = await orm().em.findOne(Usuario, { email }, { populate: ['contraseña'] });
  // Mismo mensaje si no existe el email o si la contraseña está mal:
  // así nadie puede averiguar qué emails tienen cuenta.
  const valido = usuario ? await compararContraseña(contraseña, usuario.contraseña) : false;
  if (!usuario || !valido) throw new ErrorHttp(401, 'Email o contraseña incorrectos.');
  res.json({ datos: await sesion(usuario) });
}

export async function quienSoy(_req: Request, res: Response) {
  const em = orm().em;
  const usuario = await em.findOneOrFail(Usuario, idUsuarioActual(res.locals));
  res.json({ datos: presentarUsuario(usuario, await pesoActual(em, usuario.id)) });
}

export async function cambiarContraseña(_req: Request, res: Response) {
  const { contraseñaActual, contraseñaNueva } = res.locals.body as { contraseñaActual: string; contraseñaNueva: string };
  const em = orm().em;
  const usuario = await em.findOneOrFail(Usuario, idUsuarioActual(res.locals), { populate: ['contraseña'] });
  if (!(await compararContraseña(contraseñaActual, usuario.contraseña))) {
    throw new ErrorHttp(400, 'La contraseña actual no es correcta.');
  }
  usuario.contraseña = await hashearContraseña(contraseñaNueva);
  await em.flush();
  res.status(204).end();
}
