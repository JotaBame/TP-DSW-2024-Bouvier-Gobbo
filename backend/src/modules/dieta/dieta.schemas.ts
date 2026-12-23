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

const camposDieta = z.object({
  pesoObjetivo: z.number().positive().max(500, 'El peso va en kg'),
  objetivoDieta: z.string().trim().min(1, 'Falta el objetivo').max(200),
  comidas: z.array(comidaEnLaDieta).min(1, 'La dieta necesita al menos una comida'),
});

export const schemaDieta = camposDieta;
export const schemaModificarDieta = camposDieta.partial();
export type DatosDieta = z.infer<typeof schemaModificarDieta>;

/** Listado de la dieta semanal filtrado por día. */
export const schemaFiltroSemana = z.object({ dia: z.enum(DiaSemana).optional() });
