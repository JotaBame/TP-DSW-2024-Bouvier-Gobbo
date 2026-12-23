import { z } from 'zod';
import { TipoNutriente } from './nutriente.entity.js';

export const schemaNutriente = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').max(60),
  unidadMedida: z.string().trim().min(1, 'Falta la unidad').max(10),
  tipo: z.enum(TipoNutriente),
});
export const schemaModificarNutriente = schemaNutriente.partial();
export const schemaFiltroNutrientes = z.object({ tipo: z.enum(TipoNutriente).optional() });
