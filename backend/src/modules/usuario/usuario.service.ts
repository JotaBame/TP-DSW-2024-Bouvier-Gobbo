import bcrypt from 'bcryptjs';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { Usuario } from './usuario.entity.js';
import type { DatosCrearUsuario } from './usuario.schemas.js';

/** Costo de bcrypt: cada +1 duplica el tiempo de hashear (y de adivinar por fuerza bruta). */
const RONDAS_BCRYPT = 12;

export const hashearPassword = (password: string) => bcrypt.hash(password, RONDAS_BCRYPT);
export const compararPassword = (password: string, hash: string) => bcrypt.compare(password, hash);

/** Crea un usuario con la contraseña hasheada. Avisa si el email ya existe. */
export async function crearUsuario(datos: DatosCrearUsuario): Promise<Usuario> {
  const em = orm().em;
  const { password, ...resto } = datos;
  if (await em.count(Usuario, { email: resto.email })) {
    throw new ErrorHttp(409, 'Ya hay una cuenta con ese email.');
  }
  const usuario = em.create(Usuario, { ...resto, passwordHash: await hashearPassword(password) });
  await em.flush();
  return usuario;
}
