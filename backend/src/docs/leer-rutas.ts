// Lee las rutas de los routers de Express: método, camino, qué valida cada una y quién la puede usar.
// Express guarda en router.stack, en orden, cada ruta y cada router.use(). Con eso alcanza para saber
// por qué middlewares pasa un pedido, sin escribirlo otra vez en la documentación.
import type { RequestHandler, Router } from 'express';
import { autenticar, autenticarSiHayToken, soloAdmin } from '../shared/auth/middlewares.js';
import type { MiddlewareValidar, Schemas } from '../shared/http/validar.js';

/** Un router y el camino en el que se monta, como en app.use(prefijo, rutas). */
export interface Montaje {
  prefijo: string;
  rutas: Router;
}

/**
 * Quién puede usar una ruta:
 *   publica:  cualquiera.
 *   opcional: cualquiera, pero si llega un token se tiene en cuenta.
 *   cuenta:   hay que iniciar sesión.
 *   admin:    hay que iniciar sesión y ser admin.
 */
export type Acceso = 'publica' | 'opcional' | 'cuenta' | 'admin';

export interface RutaLeida {
  prefijo: string;
  /** Como está escrita en su archivo *.routes.ts: 'GET /:id'. */
  clave: string;
  metodo: Metodo;
  /** Camino completo con el formato de OpenAPI: /api/comidas/{id}. */
  camino: string;
  schemas: Schemas;
  acceso: Acceso;
}

type Metodo = 'get' | 'post' | 'put' | 'patch' | 'delete';

const esDeValidar = (m: RequestHandler): m is MiddlewareValidar => 'schemas' in m;

function accesoDe(middlewares: RequestHandler[]): Acceso {
  if (middlewares.includes(soloAdmin)) return 'admin';
  if (middlewares.includes(autenticar)) return 'cuenta';
  if (middlewares.includes(autenticarSiHayToken)) return 'opcional';
  return 'publica';
}

export function leerRutas(montajes: readonly Montaje[]): RutaLeida[] {
  return montajes.flatMap(({ prefijo, rutas }) => {
    const leidas: RutaLeida[] = [];
    // Los router.use() valen para las rutas que vienen después.
    const paraTodas: RequestHandler[] = [];
    for (const capa of rutas.stack) {
      if (!capa.route) {
        paraTodas.push(capa.handle as RequestHandler);
        continue;
      }
      const { path, stack } = capa.route;
      // La última función de cada ruta es la del controller; las anteriores son middlewares.
      const middlewares = [...paraTodas, ...stack.map((c) => c.handle as RequestHandler)];
      const metodo = stack[0]!.method as Metodo;
      leidas.push({
        prefijo,
        clave: `${metodo.toUpperCase()} ${path}`,
        metodo,
        camino: `${prefijo}${path === '/' ? '' : path}`.replace(/:(\w+)/g, '{$1}'),
        schemas: middlewares.find(esDeValidar)?.schemas ?? {},
        acceso: accesoDe(middlewares),
      });
    }
    return leidas;
  });
}
