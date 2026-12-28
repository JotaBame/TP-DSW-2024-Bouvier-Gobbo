// Documentación de las rutas de comidas: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { datos, SIN_CUERPO, type DocsDeModulo } from '../../docs/tipos.js';
import { UNIDADES_MAXIMAS_POR_COMIDA } from '../alimento/alimento.entity.js';
import { respuestaNutriente } from '../nutriente/nutriente.docs.js';
import { UnidadAlimento } from '../tipo-alimento/tipo-alimento.entity.js';

/** Un nutriente con su cantidad total, en una comida o en un día. */
export const respuestaNutrienteSumado = respuestaNutriente
  .extend({ cantidad: z.number().meta({ description: 'En la unidadMedida del nutriente.' }) })
  .meta({ id: 'NutrienteSumado' });
export type RespuestaNutrienteSumado = z.infer<typeof respuestaNutrienteSumado>;

/** Si es true, conviene sugerirle al usuario que cambie un alimento de la comida. */
export const tieneAlimentosDadosDeBaja = z.boolean().meta({ description: 'Si es true, hay que sugerirle al usuario que cambie algún alimento.' });

export const respuestaComidaResumen = z
  .object({
    id: z.number(),
    nombre: z.string(),
    descripcion: z.string(),
    codigoCompartir: z.string().meta({ description: 'Con este código otro usuario la puede copiar.' }),
    cantidadAlimentos: z.number(),
    calorias: z.number(),
    tieneAlimentosDadosDeBaja,
  })
  .meta({ id: 'ComidaResumen' });
export type RespuestaComidaResumen = z.infer<typeof respuestaComidaResumen>;

export const respuestaComida = respuestaComidaResumen
  .extend({
    esVegana: z.boolean(),
    esVegetariana: z.boolean(),
    alimentos: z
      .array(
        z.object({
          alimentoId: z.number(),
          tipoAlimentoId: z.number(),
          nombre: z.string(),
          variedad: z.string(),
          unidadMedida: z.enum(UnidadAlimento),
          cantidadAlimento: z.number(),
          calorias: z.number(),
          nutrientes: z.array(respuestaNutrienteSumado.omit({ tipo: true })),
          activo: z.boolean(),
          esVegano: z.boolean(),
          esVegetariano: z.boolean(),
        }),
      )
      .meta({ description: 'Cuánto aporta cada alimento.' }),
    nutrientes: z.array(respuestaNutrienteSumado).meta({ description: 'El total de toda la comida.' }),
  })
  .meta({ id: 'Comida' });
export type RespuestaComida = z.infer<typeof respuestaComida>;

const ejemplo = { nombre: 'Desayuno', descripcion: 'Avena con banana', alimentos: [{ alimentoId: 1, cantidadAlimento: 50 }] };
const CANTIDADES = `\`cantidadAlimento\` va en la unidad de su tipo de alimento: g, ml o unidades (hasta ${UNIDADES_MAXIMAS_POR_COMIDA} unidades). No se puede repetir un alimento.`;
const ALIMENTO_NO_DISPONIBLE = 'Algún alimento no existe, está dado de baja o pasa el máximo de unidades.';

export const docsComidas: DocsDeModulo = {
  grupo: 'Comidas',
  descripcion: 'Las comidas que armó el usuario. Cada uno trabaja solo con las suyas.',
  rutas: {
    'GET /': {
      resumen: 'Listado de tus comidas.',
      detalle:
        'Con `nutriente` (su id) salen solo las que lo tienen, de las que más tienen cada 100 g de comida a las que menos. Para esa cuenta, los alimentos por unidad pasan a gramos con su porción de referencia y 1 ml cuenta como 1 g.',
      respuestas: { 200: datos(z.array(respuestaComidaResumen)) },
    },
    'POST /copiar': {
      resumen: 'Copia una comida con su código, como tuya.',
      detalle: 'La copia tiene un código nuevo.',
      ejemplo: { codigo: 'ABCD1234' },
      respuestas: { 201: datos(respuestaComida) },
      errores: { 404: 'No hay ninguna comida con ese código.' },
    },
    'GET /:id': { resumen: 'Una comida, con sus calorías, sus nutrientes y lo que aporta cada alimento.', respuestas: { 200: datos(respuestaComida) } },
    'POST /': {
      resumen: 'Arma una comida.',
      detalle: `Caso de uso "Usuario arma receta". ${CANTIDADES}`,
      ejemplo,
      respuestas: { 201: datos(respuestaComida) },
      errores: { 400: ALIMENTO_NO_DISPONIBLE },
    },
    'PUT /:id': {
      resumen: 'Reemplaza todos los datos de una comida.',
      detalle: `Cambiar sus alimentos puede pedir confirmación. ${CANTIDADES}`,
      ejemplo,
      respuestas: { 200: datos(respuestaComida) },
      errores: { 400: ALIMENTO_NO_DISPONIBLE },
    },
    'PATCH /:id': {
      resumen: 'Cambia algunos datos de una comida.',
      detalle: `Cambiar sus alimentos puede pedir confirmación. ${CANTIDADES}`,
      ejemplo: { nombre: 'Desayuno de avena' },
      respuestas: { 200: datos(respuestaComida) },
      errores: { 400: ALIMENTO_NO_DISPONIBLE },
    },
    'DELETE /:id': {
      resumen: 'Borra una comida.',
      respuestas: { 204: SIN_CUERPO },
      errores: { 409: 'Está en alguna de tus dietas: hay que sacarla primero.' },
    },
  },
};
