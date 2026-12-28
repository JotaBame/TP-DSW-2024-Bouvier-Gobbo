// Compara cada respuesta de la API con lo que dice su documentación (los *.docs.ts).
// Se pone adelante de la app en los tests de integración: así cada pedido que hacen también revisa la documentación.
import express, { type Express, type Request } from 'express';
import type { z } from 'zod';
import { MODULOS } from '../src/app.js';
import { DESCRIPCIONES } from '../src/docs/descripciones.js';
import { erroresDe } from '../src/docs/documento.js';
import { leerRutas } from '../src/docs/leer-rutas.js';
import { respuestaError } from '../src/docs/tipos.js';

const rutas = leerRutas(MODULOS).map((ruta) => ({
  ...ruta,
  descripcion: DESCRIPCIONES[ruta.prefijo]!.rutas[ruta.clave]!,
  formato: new RegExp(`^${ruta.camino.replace(/\{\w+\}/g, '[^/]+')}$`),
}));

/** La ruta de un pedido. Si dos coinciden (/seguida y /{id}), gana la primera, igual que en Express. */
const buscarRuta = (req: Request) => rutas.find((r) => r.metodo === req.method.toLowerCase() && r.formato.test(req.path));

/** Los campos que sobran o que no coinciden con el schema. Lista vacía si está todo bien. */
function diferencias(schema: z.ZodType, cuerpo: unknown): string[] {
  const enviado = JSON.stringify(cuerpo);
  const resultado = schema.safeParse(JSON.parse(enviado));
  if (!resultado.success) return resultado.error.issues.map((p) => `${p.path.join('.')}: ${p.message}`);
  // zod saca los campos que no conoce: si el largo cambia, la respuesta trae alguno sin documentar.
  return JSON.stringify(resultado.data).length === enviado.length ? [] : ['trae campos que no están documentados'];
}

/** Envuelve la app. "problemas" se llena con lo que no coincide, para revisarlo al final. */
export function conRevision(app: Express) {
  const problemas: string[] = [];
  const envoltorio = express();

  envoltorio.use((req, res, next) => {
    const ruta = buscarRuta(req);
    if (ruta) {
      const nombre = `${req.method} ${ruta.camino}`;
      let cuerpo: unknown;
      const json = res.json.bind(res);
      res.json = (enviado) => {
        cuerpo = enviado;
        return json(enviado);
      };
      res.on('finish', () => {
        const codigo = res.statusCode;
        const anotar = (problema: string) => problemas.push(`${nombre} (${codigo}): ${problema}`);
        if (codigo >= 400) {
          if (!erroresDe(ruta, ruta.descripcion.errores).some(([documentado]) => documentado === codigo)) anotar('código sin documentar');
          diferencias(respuestaError, cuerpo).forEach(anotar);
          return;
        }
        const schema = ruta.descripcion.respuestas[codigo as 200 | 201 | 204];
        if (schema === undefined) anotar('código sin documentar');
        else if (schema) diferencias(schema, cuerpo).forEach(anotar);
      });
    }
    next();
  });
  envoltorio.use(app);
  return { app: envoltorio, problemas };
}
