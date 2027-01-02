// Documentación de las rutas de seguimiento: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { datos, type DocsDeModulo } from '../../docs/tipos.js';
import { fechaIso, horaHHMM } from '../../shared/http/schemas-comunes.js';
import { respuestaNutrienteSumado, tieneAlimentosDadosDeBaja } from '../comida/comida.docs.js';
import { DiaSemana } from '../dieta/comida-dieta.entity.js';
import { EstadoSeguimiento } from './seguimiento-comida.entity.js';
import { macrosDiarios } from '../dieta/dieta.docs.js';

/** Las comidas de un día con su estado, y las cuentas de ese día. */
export const respuestaResumenDelDia = z.object({
  fecha: fechaIso,
  diaSemana: z.enum(DiaSemana),
  comidas: z.array(
    z.object({
      seguimientoId: z.number(),
      comidaDietaId: z.number(),
      comidaId: z.number(),
      nombre: z.string(),
      horario: horaHHMM,
      estado: z.enum(EstadoSeguimiento),
      calorias: z.number(),
      tieneAlimentosDadosDeBaja,
    }),
  ),
  caloriasConsumidas: z.number(),
  caloriasDelDia: z.number(),
  nutrientesConsumidos: z.array(respuestaNutrienteSumado),
  comidasConsumidas: z.number(),
  comidasDelDia: z.number(),
  porcentajeDeComidas: z.number().meta({ description: 'Qué parte de las comidas del día ya consumió.' }),
  porcentajeDeCalorias: z.number().meta({ description: 'Qué parte de las calorías del día ya consumió.' }),
});
export type RespuestaResumenDelDia = z.infer<typeof respuestaResumenDelDia>;

export const respuestaDiaDeSeguimiento = respuestaResumenDelDia
  .extend({
    dieta: z.object({ id: z.number(), objetivoDieta: z.string() }).nullable().meta({ description: 'La dieta que sigue, o null.' }),
    kcalDiarias: z.number().nullable().meta({ description: 'Las de la dieta que sigue, o null.' }),
    macrosDiarios: macrosDiarios.nullable().meta({ description: 'Los gramos por día de la dieta que sigue, o null.' }),
    porcentajeDeKcalDiarias: z.number().meta({ description: 'Qué parte de las kcalDiarias ya consumió.' }),
  })
  .meta({ id: 'DiaDeSeguimiento' });

export const docsSeguimiento: DocsDeModulo = {
  grupo: 'Seguimiento',
  descripcion:
    'Qué comidas de la dieta consumió el usuario cada día. Lo pendiente pasa solo a omitido al día siguiente, y los seguimientos se borran a los 3 meses.',
  rutas: {
    'GET /': {
      resumen: 'Un día de seguimiento: sus comidas, su estado y las calorías.',
      detalle:
        'Caso de uso "Usuario realiza seguimiento". Sin `fecha`, hoy. Antes deja al día los seguimientos: crea los pendientes de hoy y pasa a omitidos los de días anteriores.',
      respuestas: { 200: datos(respuestaDiaDeSeguimiento) },
    },
    'PUT /:seguimientoId': {
      resumen: 'Marca una comida de hoy como consumida, o la desmarca.',
      detalle: '`consumida: true` la pasa a cumplido y `false` la vuelve a pendiente.',
      ejemplo: { consumida: true },
      respuestas: { 200: datos(z.object({ seguimientoId: z.number(), estado: z.enum(EstadoSeguimiento) })) },
      errores: { 400: 'La comida no es de hoy.', 404: 'Esa comida no está en tu seguimiento.' },
    },
  },
};
