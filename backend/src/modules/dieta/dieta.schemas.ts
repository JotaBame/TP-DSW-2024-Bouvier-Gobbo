import { z } from 'zod';
import { DiaSemana } from './comida-dieta.entity.js';
import { fechaIso, horaHHMM } from '../../shared/http/esquemas-comunes.js';

const comidaEnLaDieta = z.object({
  /** Id del lugar en la dieta. Mandalo para modificar uno existente; sin id se crea uno nuevo. */
  id: z.number().int().positive().optional(),
  comidaId: z.number().int().positive(),
  diaSemana: z.enum(DiaSemana),
  horaAproximada: horaHHMM,
});

const camposDieta = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').max(100),
  fechaInicio: fechaIso,
  pesoObjetivo: z.number().positive().max(500).nullable().optional(),
  objetivo: z.string().trim().max(200).nullable().optional(),
  comidas: z.array(comidaEnLaDieta).min(1, 'La dieta necesita al menos una comida'),
});

export const esquemaDieta = camposDieta;
export const esquemaModificarDieta = camposDieta.partial();
export type DatosDieta = z.infer<typeof esquemaModificarDieta>;

/** Listado de la dieta semanal filtrado por día. */
export const esquemaFiltroSemana = z.object({ dia: z.enum(DiaSemana).optional() });
