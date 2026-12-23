// Firma y verifica los tokens JWT que identifican a quien hace cada petición.
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { Rol } from '../../modules/usuario/usuario.entity.js';

/** Lo que guardamos adentro del token: quién es y qué rol tiene. */
export interface DatosToken {
  idUsuario: number;
  rol: Rol;
}

export function firmarToken(datos: DatosToken): string {
  return jwt.sign(datos, env.JWT_SECRET, {
    expiresIn: env.JWT_DURACION as jwt.SignOptions['expiresIn'],
  });
}

/** Devuelve los datos del token, o null si es falso o está vencido. */
export function verificarToken(token: string): DatosToken | null {
  try {
    const datos = jwt.verify(token, env.JWT_SECRET);
    if (typeof datos === 'string' || typeof datos.idUsuario !== 'number') return null;
    return { idUsuario: datos.idUsuario, rol: datos.rol as Rol };
  } catch {
    return null;
  }
}
