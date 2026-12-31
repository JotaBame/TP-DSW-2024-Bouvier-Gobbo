// Documentación de las rutas de nutrientes: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { datos, SIN_CUERPO, type DocsDeModulo } from '../../docs/tipos.js';
import { TipoNutriente } from './nutriente.entity.js';

export const respuestaNutriente = z
  .object({
    id: z.number(),
    nombre: z.string(),
    unidadMedida: z.string().meta({ description: 'g, mg, µg...' }),
    tipo: z.enum(TipoNutriente),
  })
  .meta({ id: 'Nutriente' });
export type RespuestaNutriente = z.infer<typeof respuestaNutriente>;

export const respuestaAlimentoQueLoUsa = z
  .object({
    id: z.number(),
    nombre: z.string().meta({ description: 'El nombre de su tipo de alimento.' }),
    variedad: z.string(),
  })
  .meta({ id: 'AlimentoQueLoUsa' });
export type RespuestaAlimentoQueLoUsa = z.infer<typeof respuestaAlimentoQueLoUsa>;

const ejemplo = { nombre: 'Vitamina K', unidadMedida: 'µg', tipo: TipoNutriente.MICRO };
const NOMBRE_REPETIDO = 'Ya hay un nutriente con ese nombre.';

export const docsNutrientes: DocsDeModulo = {
  grupo: 'Nutrientes',
  descripcion: 'Los macro y micronutrientes que puede tener un alimento.',
  rutas: {
    'GET /': { resumen: 'Listado de nutrientes.', respuestas: { 200: datos(z.array(respuestaNutriente)) } },
    'GET /:id': { resumen: 'Un nutriente.', respuestas: { 200: datos(respuestaNutriente) } },
    'GET /:id/alimentos': {
      resumen: 'Alimentos que tienen cargado ese nutriente.',
      detalle: 'Sirve para ver a cuáles afecta antes de borrarlo.',
      respuestas: { 200: datos(z.array(respuestaAlimentoQueLoUsa)) },
    },
    'POST /': {
      resumen: 'Agrega un nutriente.',
      ejemplo,
      respuestas: { 201: datos(respuestaNutriente) },
      errores: { 409: NOMBRE_REPETIDO },
    },
    'PUT /:id': {
      resumen: 'Reemplaza todos los datos de un nutriente.',
      ejemplo,
      respuestas: { 200: datos(respuestaNutriente) },
      errores: { 409: NOMBRE_REPETIDO },
    },
    'PATCH /:id': {
      resumen: 'Cambia algunos datos de un nutriente.',
      ejemplo: { unidadMedida: 'mg' },
      respuestas: { 200: datos(respuestaNutriente) },
      errores: { 409: NOMBRE_REPETIDO },
    },
    'DELETE /:id': {
      resumen: 'Borra un nutriente.',
      detalle: 'Con `sacarDeAlimentos=true` primero se saca de todos los alimentos que lo usan.',
      respuestas: { 204: SIN_CUERPO },
      errores: { 409: 'Lo usa algún alimento y no vino `sacarDeAlimentos=true`.' },
    },
  },
};
