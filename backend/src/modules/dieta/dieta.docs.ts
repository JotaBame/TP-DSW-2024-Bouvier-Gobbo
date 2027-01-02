// Documentación de las rutas de dietas: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { datos, SIN_CUERPO, type DocsDeModulo } from '../../docs/tipos.js';
import { fechaIso, horaHHMM } from '../../shared/http/schemas-comunes.js';
import { tieneAlimentosDadosDeBaja } from '../comida/comida.docs.js';
import { DiaSemana } from './comida-dieta.entity.js';

/** Gramos por día de cada macronutriente, según las kcalDiarias y el último peso. */
export const macrosDiarios = z
  .object({
    proteinas: z.number().meta({ description: '1,6 g por kg del último peso.' }),
    grasas: z.number().meta({ description: 'El 30% de las kcalDiarias (9 kcal por gramo).' }),
    carbohidratos: z.number().meta({ description: 'Las kcal que sobran (4 kcal por gramo). 0 si no sobra nada.' }),
  })
  .meta({ id: 'MacrosDiarios', description: 'Gramos por día, enteros (ver "Calorías diarias" en el README).' });

export const respuestaDietaResumen = z
  .object({
    id: z.number(),
    fechaCreacion: fechaIso,
    pesoObjetivo: z.number().meta({ description: 'En kg.' }),
    objetivoDieta: z.string(),
    duracionEnDias: z.number().nullable().meta({ description: 'null si no tiene fecha de fin.' }),
    codigoCompartir: z.string().meta({
      description: 'No se guarda: lleva adentro la dieta entera, con sus comidas, días y horarios. Empieza con `D1.`, distingue mayúsculas y puede tener cientos de caracteres.',
    }),
    seguida: z.boolean().meta({ description: 'Si es la dieta que seguís.' }),
    cantidadComidas: z.number(),
  })
  .meta({ id: 'DietaResumen' });
export type RespuestaDietaResumen = z.infer<typeof respuestaDietaResumen>;

export const respuestaDieta = respuestaDietaResumen
  .extend({
    kcalDiarias: z.number().meta({ description: 'Las que necesita el usuario por día (ver "Calorías diarias" en el README).' }),
    macrosDiarios,
    semana: z.array(
      z.object({
        diaSemana: z.enum(DiaSemana),
        comidas: z.array(
          z.object({
            id: z.number().meta({ description: 'El de la comida en la dieta. Se manda en el PUT o PATCH para conservarla.' }),
            comidaId: z.number(),
            nombre: z.string(),
            horario: horaHHMM,
            calorias: z.number(),
            tieneAlimentosDadosDeBaja,
          }),
        ),
        calorias: z.number(),
        diferencia: z.number().meta({ description: 'Calorías del día menos kcalDiarias.' }),
        porcentajeDiferencia: z.number(),
        fueraDeMargen: z.boolean().meta({ description: 'true si el día se aleja más de un 2,5% de las kcalDiarias.' }),
      }),
    ),
    avisos: z.array(z.string()).meta({ description: 'En palabras, los días fuera de margen. No impiden guardar la dieta.' }),
  })
  .meta({ id: 'Dieta' });
export type RespuestaDieta = z.infer<typeof respuestaDieta>;

const ejemplo = {
  pesoObjetivo: 60,
  objetivoDieta: 'Definición',
  duracionEnDias: 90,
  comidas: [{ comidaId: 1, diaSemana: 'todos', horario: '08:00' }],
};
const LISTA_DE_COMIDAS =
  'En `comidas`, las que vienen con `id` se actualizan, las que vienen sin `id` se agregan y las que faltan se sacan. Sacar o cambiar una ya consumida pide confirmación. Si `objetivoDieta` viene vacío (o falta en un PUT), toma un nombre genérico.';
const COMIDA_AJENA = 'Alguna comida de la lista no existe o no es tuya.';

export const docsDietas: DocsDeModulo = {
  grupo: 'Dietas',
  descripcion: 'Las dietas semanales que armó el usuario. Cada uno trabaja solo con las suyas.',
  rutas: {
    'GET /': { resumen: 'Listado de tus dietas, sin sus comidas.', respuestas: { 200: datos(z.array(respuestaDietaResumen)) } },
    'GET /seguida': {
      resumen: 'La dieta que seguís con su semana, o null si no seguís ninguna.',
      detalle: 'Caso de uso "Usuario consulta dieta semanal". Con `dia` trae solo ese día.',
      respuestas: { 200: datos(respuestaDieta.nullable()) },
    },
    'POST /copiar': {
      resumen: 'Importa una dieta con su código, como tuya.',
      detalle:
        'Sirve aunque la original ya no exista. Se arman sus comidas como comidas tuyas, con sus días, horarios y duración. La copia empieza hoy. Un alimento que el admin borró queda afuera, y `mensaje` lo dice.',
      ejemplo: { codigo: 'D1.HcoxCgIxEEDRqyy_nmIsFJ1O8BYhxZiNEJBZIUSQZU_lEbyYaPngrSwYl3pr0Ur7vAPhgR1UmAd2UqFgaSX-rftrxIIwY5yfNXwqS0xXDw9HcCylnew15y0L_UcV7iNqR9CjqZLz9gU' },
      respuestas: { 201: z.object({ datos: respuestaDieta, mensaje: z.string().optional().meta({ description: 'Si algún alimento no se pudo copiar.' }) }) },
      errores: { 400: 'El código está roto, es de una comida, o ninguno de sus alimentos existe ya.' },
    },
    'POST /dejar-de-seguir': {
      resumen: 'Deja de seguir la dieta que seguías.',
      detalle: 'Se borran sus pendientes de hoy. Los cumplidos se quedan.',
      respuestas: { 204: SIN_CUERPO },
    },
    'GET /:id': { resumen: 'Una dieta con su semana.', detalle: 'Con `dia` trae solo ese día.', respuestas: { 200: datos(respuestaDieta) } },
    'POST /': {
      resumen: 'Arma una dieta.',
      detalle:
        'Caso de uso "Usuario arma dieta". Sin `objetivoDieta` (o vacío) se llama "Dieta 1", "Dieta 2"... `diaSemana: "todos"` pone la comida los 7 días. Sin `duracionEnDias` (o con null) no tiene fecha de fin.',
      ejemplo,
      respuestas: { 201: datos(respuestaDieta) },
      errores: { 400: COMIDA_AJENA },
    },
    'POST /:id/seguir': {
      resumen: 'Empieza a seguir una dieta.',
      detalle: 'Se borran los pendientes de hoy de la que seguías (los cumplidos se quedan) y se crean los de la nueva.',
      respuestas: { 200: datos(respuestaDieta) },
    },
    'PUT /:id': {
      resumen: 'Reemplaza todos los datos de una dieta.',
      detalle: LISTA_DE_COMIDAS,
      ejemplo,
      respuestas: { 200: datos(respuestaDieta) },
      errores: { 400: COMIDA_AJENA },
    },
    'PATCH /:id': {
      resumen: 'Cambia algunos datos de una dieta.',
      detalle: LISTA_DE_COMIDAS,
      ejemplo: { objetivoDieta: 'Mantener el peso' },
      respuestas: { 200: datos(respuestaDieta) },
      errores: { 400: COMIDA_AJENA },
    },
    'DELETE /:id': {
      resumen: 'Borra una dieta con sus seguimientos.',
      detalle: 'Si tiene comidas consumidas, pide confirmación.',
      respuestas: { 204: SIN_CUERPO },
    },
  },
};
