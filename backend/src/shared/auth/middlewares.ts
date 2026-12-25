// Middlewares que protegen las rutas.
//   autenticar: exige un token válido (si no, 401).
//   autorizar:  exige además uno de los roles indicados (si no, 403).
//   autenticarSiHayToken: para rutas públicas; si llega un token válido, deja al usuario en res.locals.
import type { RequestHandler } from 'express';
import { ErrorHttp } from '../http/errores.js';
import { verificarToken, type DatosToken } from './token.js';
import type { Rol } from '../../modules/usuario/usuario.entity.js';

// Le dice a TypeScript que res.locals puede tener el usuario logueado.
declare global {
  namespace Express {
    interface Locals {
      usuario?: DatosToken;
    }
  }
}

export const autenticar: RequestHandler = (req, res, next) => {
  const encabezado = req.headers.authorization ?? '';
  const [scheme, token] = encabezado.split(' ');
  if (scheme !== 'Bearer' || !token) {
    throw new ErrorHttp(401, 'Tenés que iniciar sesión.');
  }
  const datos = verificarToken(token);
  if (!datos) {
    throw new ErrorHttp(401, 'La sesión no es válida o venció. Iniciá sesión otra vez.');
  }
  res.locals.usuario = datos;
  next();
};

/**
 * Para rutas que se pueden usar sin cuenta (por ejemplo, ver alimentos).
 * Si llega un token válido, guarda al usuario como autenticar (así un admin sigue viendo lo suyo).
 * Si no llega, o es falso o venció, sigue como visitante: una ruta pública no debería fallar por eso.
 */
export const autenticarSiHayToken: RequestHandler = (req, res, next) => {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  const datos = scheme === 'Bearer' && token ? verificarToken(token) : null;
  if (datos) res.locals.usuario = datos;
  next();
};

export function autorizar(...rolesPermitidos: Rol[]): RequestHandler {
  return (_req, res, next) => {
    const usuario = res.locals.usuario;
    if (!usuario) throw new ErrorHttp(401, 'Tenés que iniciar sesión.');
    if (!rolesPermitidos.includes(usuario.rol)) {
      throw new ErrorHttp(403, 'No tenés permiso para hacer esto.');
    }
    next();
  };
}

/** Id del usuario logueado. Usar solo en rutas que pasaron por autenticar. */
export function idUsuarioActual(locals: { usuario?: DatosToken }): number {
  if (!locals.usuario) throw new ErrorHttp(401, 'Tenés que iniciar sesión.');
  return locals.usuario.idUsuario;
}
