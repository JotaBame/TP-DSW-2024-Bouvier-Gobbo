// Documentación de las rutas de alimentos: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { datos, datosConMensaje, SIN_CUERPO, type DocsDeModulo } from '../../docs/tipos.js';
import { respuestaNutriente } from '../nutriente/nutriente.docs.js';
import { respuestaTipoAlimento } from '../tipo-alimento/tipo-alimento.docs.js';

export const respuestaAlimentoResumen = respuestaTipoAlimento
  .extend({
    tipoAlimentoId: z.number(),
    nombre: z.string().meta({ description: 'El nombre de su tipo de alimento.' }),
    variedad: z.string(),
    kcalPor100g: z.number().meta({ description: 'Cada 100 g (o 100 ml).' }),
    kcalPorPorcion: z.number().meta({ description: 'Para una porción de referencia.' }),
    activo: z.boolean().optional().meta({ description: 'Solo lo ve el admin: true solo si el alimento y su tipo están activos.' }),
  })
  .meta({ id: 'AlimentoResumen' });
export type RespuestaAlimentoResumen = z.infer<typeof respuestaAlimentoResumen>;

export const respuestaAlimento = respuestaAlimentoResumen
  .extend({
    nutrientes: z.array(
      respuestaNutriente.extend({
        cantidadPor100g: z.number(),
        cantidadPorPorcion: z.number(),
      }),
    ),
  })
  .meta({ id: 'Alimento' });
export type RespuestaAlimento = z.infer<typeof respuestaAlimento>;

const ejemplo = { tipoAlimentoId: 1, variedad: 'Ecuador', kcalPor100g: 89, nutrientes: [{ nutrienteId: 1, cantidadPor100g: 1.1 }] };
const AVISO_CAMBIO = 'Cambiar las calorías, los nutrientes o el tipo no pide confirmación: se avisa a quienes lo tienen en una comida (ver `GET /api/comidas/avisos`).';
const LISTA_DE_NUTRIENTES = '`nutrientes` puede ir vacío, pero no puede repetir ninguno.';
const TIPO_O_NUTRIENTE = 'El tipo está dado de baja o algún nutriente no existe.';

export const docsAlimentos: DocsDeModulo = {
  grupo: 'Alimentos',
  descripcion: 'Cada alimento es una variedad de un tipo de alimento. Está activo solo si él y su tipo lo están; `activo` lo ve solo el admin.',
  rutas: {
    'GET /': {
      resumen: 'Listado de alimentos, sin sus nutrientes.',
      detalle:
        'Hace falta `nombre` con al menos 2 letras o `tipoAlimento`: sin eso devuelve una lista vacía. Devuelve hasta 50, y `hayMas` dice si quedaron otros afuera. `nombre` busca en el tipo y en la variedad. `tipoAlimento` y `nutriente` van con su id. Con `nutriente` salen solo los que lo tienen, de los que más tienen cada 100 g a los que menos. `incluirInactivos` solo lo tiene en cuenta si lo pide un admin.',
      respuestas: {
        200: z.object({
          datos: z.array(respuestaAlimentoResumen),
          hayMas: z.boolean().meta({ description: 'true si hay más de 50 y quedaron afuera: hay que buscar con más detalle.' }),
        }),
      },
    },
    'GET /:id': {
      resumen: 'Un alimento con su valor nutricional.',
      respuestas: { 200: datos(respuestaAlimento) },
      errores: { 404: 'No existe, o está dado de baja y no lo pide un admin.' },
    },
    'POST /': {
      resumen: 'Agrega un alimento.',
      detalle: `Caso de uso "Administrador añade alimentos". ${LISTA_DE_NUTRIENTES}`,
      ejemplo,
      respuestas: { 201: datos(respuestaAlimento) },
      errores: { 400: TIPO_O_NUTRIENTE, 404: 'El tipo de alimento no existe.' },
    },
    'PUT /:id': {
      resumen: 'Reemplaza todos los datos de un alimento.',
      detalle: `${AVISO_CAMBIO} ${LISTA_DE_NUTRIENTES}`,
      ejemplo,
      respuestas: { 200: datos(respuestaAlimento) },
      errores: { 400: TIPO_O_NUTRIENTE },
    },
    'PATCH /:id': {
      resumen: 'Cambia algunos datos de un alimento.',
      detalle: `${AVISO_CAMBIO} ${LISTA_DE_NUTRIENTES}`,
      ejemplo: { kcalPor100g: 92 },
      respuestas: { 200: datos(respuestaAlimento) },
      errores: { 400: TIPO_O_NUTRIENTE },
    },
    'DELETE /:id': {
      resumen: 'Borra un alimento o lo da de baja.',
      detalle:
        'Caso de uso "Administrador elimina alimento". Si ninguna comida lo usa, se borra (204). Si alguna lo usa, queda dado de baja (200) y se le sugiere a quien lo usa que lo cambie.',
      respuestas: { 204: SIN_CUERPO, 200: datosConMensaje(respuestaAlimentoResumen) },
    },
    'POST /:id/reactivar': {
      resumen: 'Reactiva un alimento.',
      respuestas: { 200: datos(respuestaAlimentoResumen) },
      errores: { 400: 'Su tipo de alimento está dado de baja: hay que reactivarlo primero.' },
    },
  },
};
