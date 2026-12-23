// Registro, login y datos de la sesión.
import type { Request, Response } from 'express';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { firmarToken } from '../../shared/auth/token.js';
import { idUsuarioActual } from '../../shared/auth/middlewares.js';
import { Rol, Usuario } from '../usuario/usuario.entity.js';
import { compararContraseña, crearUsuario, hashearContraseña } from '../usuario/usuario.service.js';
import { presentarUsuario } from '../usuario/usuario.presentar.js';
import type { DatosRegistro } from '../usuario/usuario.schemas.js';

/** Respuesta de registro y login: el token y los datos del usuario. */
function sesion(usuario: Usuario) {
  return { token: firmarToken({ idUsuario: usuario.id, rol: usuario.rol }), usuario: presentarUsuario(usuario) };
}

export async function registrar(_req: Request, res: Response) {
  const datos = res.locals.body as DatosRegistro;
  // Por el registro público solo se crean usuarios comunes, nunca admins.
  const usuario = await crearUsuario({ ...datos, rol: Rol.USUARIO });
  res.status(201).json({ datos: sesion(usuario) });
}

export async function iniciarSesion(_req: Request, res: Response) {
  const { email, contraseña } = res.locals.body as { email: string; contraseña: string };
  const usuario = await orm().em.findOne(Usuario, { email }, { populate: ['contraseña'] });
  // Mismo mensaje si no existe el email o si la contraseña está mal:
  // así nadie puede averiguar qué emails tienen cuenta.
  const valido = usuario ? await compararContraseña(contraseña, usuario.contraseña) : false;
  if (!usuario || !valido) throw new ErrorHttp(401, 'Email o contraseña incorrectos.');
  res.json({ datos: sesion(usuario) });
}

export async function quienSoy(_req: Request, res: Response) {
  const usuario = await orm().em.findOneOrFail(Usuario, idUsuarioActual(res.locals));
  res.json({ datos: presentarUsuario(usuario) });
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
