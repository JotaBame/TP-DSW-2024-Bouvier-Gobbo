import bcrypt from 'bcryptjs';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { Usuario } from './usuario.entity.js';
import type { DatosCrearUsuario } from './usuario.schemas.js';

/** Costo de bcrypt: cada +1 duplica el tiempo de hashear (y de adivinar por fuerza bruta). */
const RONDAS_BCRYPT = 12;

export const hashearContraseña = (contraseña: string) => bcrypt.hash(contraseña, RONDAS_BCRYPT);
export const compararContraseña = (contraseña: string, hash: string) => bcrypt.compare(contraseña, hash);

/** Crea un usuario con la contraseña hasheada. Avisa si el email ya existe. */
export async function crearUsuario(datos: DatosCrearUsuario): Promise<Usuario> {
  const em = orm().em;
  const { contraseña, ...resto } = datos;
  if (await em.count(Usuario, { email: resto.email })) {
    throw new ErrorHttp(409, 'Ya hay una cuenta con ese email.');
  }
  const usuario = em.create(Usuario, { ...resto, contraseña: await hashearContraseña(contraseña) });
  await em.flush();
  return usuario;
}
