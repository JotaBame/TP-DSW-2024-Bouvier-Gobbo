import { z } from 'zod';
import { DiaSemana } from './comida-dieta.entity.js';
import { horaHHMM } from '../../shared/http/schemas-comunes.js';

/** Un día puntual, o "todos" para repetir la misma comida los 7 días. */
const diaOTodos = z.union([z.enum(DiaSemana), z.literal('todos')]);

const comidaEnLaDieta = z.object({
  /** Id de la ComidaDieta. Viene si ya existía (se modifica); si no viene, se crea una nueva. */
  id: z.number().int().positive().optional(),
  comidaId: z.number().int().positive(),
  diaSemana: diaOTodos,
  horario: horaHHMM,
});

/** Duración máxima que se puede poner a una dieta, en días (10 años). */
export const DURACION_MAXIMA_DIAS = 3650;

const camposDieta = z.object({
  pesoObjetivo: z.number().positive().max(500, 'El peso va en kg'),
  /** Opcional: si no viene o viene vacío, la dieta se llama "Dieta 1", "Dieta 2"... */
  objetivoDieta: z.string().trim().max(200).optional(),
  /** Opcional. null (o no mandarla) la deja sin fecha de fin. */
  duracionEnDias: z
    .number()
    .int('La duración va en días enteros')
    .min(1, 'La duración tiene que ser de al menos un día')
    .max(DURACION_MAXIMA_DIAS, `La duración puede ser de hasta ${DURACION_MAXIMA_DIAS} días`)
    .nullable()
    .optional(),
  comidas: z.array(comidaEnLaDieta).min(1, 'La dieta necesita al menos una comida'),
});

export const schemaDieta = camposDieta;
export const schemaModificarDieta = camposDieta.partial();
export type DatosDieta = z.infer<typeof schemaModificarDieta>;

/** Listado de la dieta semanal filtrado por día. */
export const schemaFiltroSemana = z.object({ dia: z.enum(DiaSemana).optional() });

/** Ruta del admin: una dieta de un usuario. */
export const paramDietaDeUsuario = z.object({
  id: z.coerce.number().int().positive('El id tiene que ser un número positivo'),
  dietaId: z.coerce.number().int().positive('El id tiene que ser un número positivo'),
});
export type ParamDietaDeUsuario = z.infer<typeof paramDietaDeUsuario>;
