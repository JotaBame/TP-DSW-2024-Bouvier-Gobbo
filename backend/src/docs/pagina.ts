// Las rutas de la documentación:
//   GET /api/docs         -> página para leer y probar cada ruta (Swagger UI)
//   GET /api/openapi.json -> el documento OpenAPI, para importarlo en otras herramientas (Postman, Insomnia...)
import { Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import { crearDocumento } from './documento.js';
import type { Montaje } from './leer-rutas.js';

/** Los colores de la app (los mismos --color-marca de frontend/src/index.css). */
const VERDE = '#059669';
const VERDE_OSCURO = '#065f46';

const ESTILO = `
  .swagger-ui .topbar { display: none }
  .swagger-ui .info { margin: 32px 0 }
  .swagger-ui .info .title { color: ${VERDE_OSCURO} }
  .swagger-ui .info a { color: ${VERDE} }
  .swagger-ui .btn.authorize { color: ${VERDE}; border-color: ${VERDE} }
  .swagger-ui .btn.authorize svg { fill: ${VERDE} }
  .swagger-ui .btn.execute { background: ${VERDE}; border-color: ${VERDE} }
`;

export function rutasDocs(montajes: readonly Montaje[]): Router {
  const documento = crearDocumento(montajes);
  const rutas = Router();
  rutas.get('/openapi.json', (_req, res) => {
    res.json(documento);
  });
  rutas.use(
    '/docs',
    swaggerUi.serve,
    swaggerUi.setup(documento, {
      customSiteTitle: 'API de Bizz Fitness',
      customCss: ESTILO,
      swaggerOptions: {
        // Listas para probar, sin apretar "Try it out" en cada una.
        tryItOutEnabled: true,
        // El token queda guardado aunque se recargue la página.
        persistAuthorization: true,
        displayRequestDuration: true,
        // Solo los grupos a la vista: se abren con un clic.
        docExpansion: 'none',
        defaultModelsExpandDepth: 0,
      },
    }),
  );
  return rutas;
}
