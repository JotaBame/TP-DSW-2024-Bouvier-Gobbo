// Arma la app de Express: middlewares, rutas y manejo de errores.
// No se conecta a la base ni escucha un puerto: eso lo hace server.ts.
// Así los tests pueden usar la app sin levantar un servidor.
import express from 'express';
import cors from 'cors';
import { RequestContext } from '@mikro-orm/core';
import { env } from './config/env.js';
import { orm } from './shared/db/orm.js';
import { manejarErrores, rutaInexistente } from './shared/http/errores.js';
import { leerZonaHoraria } from './shared/http/zona-horaria.js';
import { rutasAuth } from './modules/auth/auth.routes.js';
import { rutasUsuarios } from './modules/usuario/usuario.routes.js';
import { rutasNutrientes } from './modules/nutriente/nutriente.routes.js';
import { rutasTiposAlimento } from './modules/tipo-alimento/tipo-alimento.routes.js';
import { rutasAlimentos } from './modules/alimento/alimento.routes.js';
import { rutasComidas } from './modules/comida/comida.routes.js';
import { rutasDietas } from './modules/dieta/dieta.routes.js';
import { rutasSeguimiento } from './modules/seguimiento/seguimiento.routes.js';
import { rutasDocs } from './docs/pagina.js';
import type { Montaje } from './docs/leer-rutas.js';

/** Tamaño máximo del cuerpo JSON de una petición. */
const LIMITE_BODY = '100kb';

/** Las rutas de la API y dónde se montan. La documentación (src/docs) se arma con esta misma lista. */
export const MODULOS: Montaje[] = [
  { prefijo: '/api/auth', rutas: rutasAuth },
  { prefijo: '/api/usuarios', rutas: rutasUsuarios },
  { prefijo: '/api/nutrientes', rutas: rutasNutrientes },
  { prefijo: '/api/tipos-alimento', rutas: rutasTiposAlimento },
  { prefijo: '/api/alimentos', rutas: rutasAlimentos },
  { prefijo: '/api/comidas', rutas: rutasComidas },
  { prefijo: '/api/dietas', rutas: rutasDietas },
  { prefijo: '/api/seguimiento', rutas: rutasSeguimiento },
];

export function crearApp() {
  const app = express();

  // Solo los orígenes de CORS_ORIGINS pueden llamar a la API desde un navegador.
  app.use(cors({ origin: env.CORS_ORIGINS }));
  app.use(express.json({ limit: LIMITE_BODY }));
  // Zona horaria del cliente, para saber qué día es "hoy" para él.
  app.use(leerZonaHoraria);

  // Para comprobar que el servidor está vivo (lo usa el hosting).
  app.get('/salud', (_req, res) => {
    res.json({ ok: true });
  });

  // Documentación de la API: /api/docs y /api/openapi.json. No usa la base.
  app.use('/api', rutasDocs(MODULOS));

  // Cada petición usa su propia copia del EntityManager, así no se mezclan datos entre usuarios.
  app.use((_req, _res, next) => RequestContext.create(orm().em, next));

  for (const { prefijo, rutas } of MODULOS) app.use(prefijo, rutas);

  app.use(rutaInexistente);
  app.use(manejarErrores);
  return app;
}
