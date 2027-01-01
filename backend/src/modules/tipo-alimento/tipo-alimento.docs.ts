// Documentación de las rutas de tipos de alimento: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { BUSQUEDA, datos, datosConMensaje, paginado, SIN_CUERPO, type DocsDeModulo } from '../../docs/tipos.js';
import { UnidadAlimento } from './tipo-alimento.entity.js';

export const respuestaTipoAlimento = z
  .object({
    id: z.number(),
    nombre: z.string(),
    unidadMedida: z.enum(UnidadAlimento),
    porcionReferencia: z.number().meta({ description: 'En g o ml. Si se mide por unidad, lo que pesa en promedio una unidad.' }),
    esVegetariano: z.boolean(),
    esVegano: z.boolean(),
    activo: z.boolean().optional().meta({ description: 'Solo lo ve el admin. A los demás no les llegan los dados de baja.' }),
  })
  .meta({ id: 'TipoAlimento' });
export type RespuestaTipoAlimento = z.infer<typeof respuestaTipoAlimento>;

export const respuestaTipoAlimentoConVariedades = respuestaTipoAlimento
  .extend({
    alimentos: z
      .array(z.object({ id: z.number(), variedad: z.string(), kcalPor100g: z.number(), activo: z.boolean().optional() }))
      .meta({ description: 'Sus variedades. Quien no es admin no ve las dadas de baja, ni su `activo`.' }),
  })
  .meta({ id: 'TipoAlimentoConVariedades' });
export type RespuestaTipoAlimentoConVariedades = z.infer<typeof respuestaTipoAlimentoConVariedades>;

const ejemplo = { nombre: 'Banana', unidadMedida: UnidadAlimento.UNIDAD, porcionReferencia: 120, esVegetariano: true, esVegano: true };
const AVISO_CAMBIO = 'Cambiar la unidad o la porción no pide confirmación: se avisa a quienes tienen sus variedades en una comida.';
const REGLA_VEGANO = 'Un alimento vegano también tiene que ser vegetariano.';
const NOMBRE_REPETIDO = 'Ya hay un tipo de alimento con ese nombre.';

export const docsTiposAlimento: DocsDeModulo = {
  grupo: 'Tipos de alimento',
  descripcion: 'Un tipo de alimento es el alimento en general (por ejemplo, "Banana"). Sus variedades o marcas son los alimentos.',
  rutas: {
    'GET /': {
      resumen: 'Buscador de tipos de alimento (el de armar comida).',
      detalle:
        `${BUSQUEDA} Primero salen los tipos cuyo nombre coincide. Después, los que coinciden por una variedad, con esa variedad en \`coincidencia\`. ` +
        'Sin `orden`, cada grupo va del que mejor coincide al que peor; con `orden=asc` o `desc`, por nombre. Quien no es admin no ve los tipos sin variedades activas. `incluirInactivos` solo lo tiene en cuenta si lo pide un admin.',
      respuestas: {
        200: paginado(
          respuestaTipoAlimento.extend({
            cantidadVariedades: z.number().meta({ description: 'Cuántas de sus variedades coinciden con la búsqueda (todas, si el nombre del tipo coincide).' }),
            kcalMinima: z.number().nullable().meta({ description: 'Las kcal cada 100 g más bajas entre esas variedades. null si no tiene ninguna.' }),
            kcalMaxima: z.number().nullable().meta({ description: 'Las kcal cada 100 g más altas entre esas variedades. null si no tiene ninguna.' }),
            coincidencia: z
              .object({ id: z.number(), variedad: z.string() })
              .optional()
              .meta({ description: 'Solo si el tipo salió por una variedad: la que mejor coincide. Con su id se la encuentra en `GET /{id}`.' }),
          }),
        ),
      },
    },
    'GET /:id': {
      resumen: 'Un tipo de alimento con sus variedades.',
      respuestas: { 200: datos(respuestaTipoAlimentoConVariedades) },
      errores: { 404: 'No existe, o está dado de baja y no lo pide un admin.' },
    },
    'POST /': {
      resumen: 'Agrega un tipo de alimento.',
      detalle: `Si no viene \`porcionReferencia\`, es 100. ${REGLA_VEGANO}`,
      ejemplo,
      respuestas: { 201: datos(respuestaTipoAlimentoConVariedades) },
      errores: { 409: NOMBRE_REPETIDO },
    },
    'PUT /:id': {
      resumen: 'Reemplaza todos los datos de un tipo de alimento.',
      detalle: `${AVISO_CAMBIO} ${REGLA_VEGANO}`,
      ejemplo,
      respuestas: { 200: datos(respuestaTipoAlimentoConVariedades) },
      errores: { 409: NOMBRE_REPETIDO },
    },
    'PATCH /:id': {
      resumen: 'Cambia algunos datos de un tipo de alimento.',
      detalle: `${AVISO_CAMBIO} ${REGLA_VEGANO}`,
      ejemplo: { porcionReferencia: 110 },
      respuestas: { 200: datos(respuestaTipoAlimentoConVariedades) },
      errores: { 409: NOMBRE_REPETIDO },
    },
    'DELETE /:id': {
      resumen: 'Borra un tipo de alimento o lo da de baja.',
      detalle: 'Si ninguna comida usa sus variedades, se borra con ellas (204). Si alguna las usa, se da de baja con todas sus variedades (200).',
      respuestas: { 204: SIN_CUERPO, 200: datosConMensaje(respuestaTipoAlimentoConVariedades) },
    },
    'POST /:id/reactivar': {
      resumen: 'Reactiva un tipo de alimento con todas sus variedades.',
      respuestas: { 200: datos(respuestaTipoAlimentoConVariedades) },
    },
  },
};
