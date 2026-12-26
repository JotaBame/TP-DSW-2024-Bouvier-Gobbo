import bcrypt from 'bcryptjs';
import type { EntityManager } from '@mikro-orm/core';
import { orm } from '../../shared/db/orm.js';
import { ErrorHttp } from '../../shared/http/errores.js';
import { Usuario } from './usuario.entity.js';
import { HistorialPesoUsuario } from './historial-peso-usuario.entity.js';
import type { DatosCrearUsuario } from './usuario.schemas.js';

/** Costo de bcrypt: cada +1 duplica el tiempo de hashear (y de adivinar por fuerza bruta). */
const RONDAS_BCRYPT = 12;

export const hashearContraseña = (contraseña: string) => bcrypt.hash(contraseña, RONDAS_BCRYPT);
export const compararContraseña = (contraseña: string, hash: string) => bcrypt.compare(contraseña, hash);

/**
 * Crea un usuario con la contraseña hasheada y su primer peso en el historial.
 * Avisa si el email ya existe. "fecha" es el día de hoy en la zona del usuario.
 */
export async function crearUsuario(datos: DatosCrearUsuario, fecha: string): Promise<Usuario> {
  const em = orm().em;
  const { contraseña, peso, ...resto } = datos;
  if (await em.count(Usuario, { email: resto.email })) {
    throw new ErrorHttp(409, 'Ya hay una cuenta con ese email.');
  }
  const usuario = em.create(Usuario, { ...resto, contraseña: await hashearContraseña(contraseña) });
  em.create(HistorialPesoUsuario, { usuario, fecha, peso });
  await em.flush();
  return usuario;
}

/** Agrega un peso al historial del usuario. Cada cambio de peso queda registrado con su fecha. */
export function registrarPeso(em: EntityManager, usuario: Usuario, peso: number, fecha: string) {
  return em.create(HistorialPesoUsuario, { usuario, fecha, peso });
}

/** El peso actual: el más nuevo del historial (si hay dos el mismo día, el último que se cargó). */
export async function pesoActual(em: EntityManager, idUsuario: number): Promise<number | null> {
  const ultimo = await em.findOne(HistorialPesoUsuario, { usuario: idUsuario }, { orderBy: { fecha: 'desc', id: 'desc' } });
  return ultimo?.peso ?? null;
}
