import { z } from 'zod';
import { KCAL_MAXIMAS, UnidadAlimento } from './alimento.entity.js';

const nutrienteDelAlimento = z.object({
  nutrienteId: z.number().int().positive(),
  cantidadCada100g: z.number('La cantidad del nutriente tiene que ser un número').min(0, 'La cantidad no puede ser negativa'),
});

const camposAlimento = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').max(100),
  marca: z.string().trim().min(1, 'Falta la marca').max(80),
  unidadMedida: z.enum(UnidadAlimento),
  kcalCada100g: z
    .number('Las calorías tienen que ser un número')
    .int('Las calorías van sin decimales')
    .min(0, 'Las calorías no pueden ser negativas')
    .max(KCAL_MAXIMAS, `Las calorías no pueden pasar de ${KCAL_MAXIMAS}`),
  esVegetariano: z.boolean(),
  esVegano: z.boolean(),
  nutrientes: z.array(nutrienteDelAlimento),
});

/** Reglas que cruzan campos. Se aplican igual en POST, PUT y PATCH. */
function reglasAlimento<T extends z.ZodType<Partial<z.infer<typeof camposAlimento>>>>(schema: T) {
  return schema
    .refine((a) => !(a.esVegano && a.esVegetariano === false), {
      message: 'Un alimento vegano también es vegetariano',
      path: ['esVegetariano'],
    })
    .refine((a) => !a.nutrientes || new Set(a.nutrientes.map((n) => n.nutrienteId)).size === a.nutrientes.length, {
      message: 'Hay un nutriente repetido',
      path: ['nutrientes'],
    });
}

export const schemaAlimento = reglasAlimento(camposAlimento);
export const schemaModificarAlimento = reglasAlimento(camposAlimento.partial());
export type DatosAlimento = Partial<z.infer<typeof camposAlimento>>;

export const schemaFiltroAlimentos = z.object({
  nombre: z.string().trim().optional(),
  marca: z.string().trim().optional(),
  vegano: z.stringbool().optional(),
  vegetariano: z.stringbool().optional(),
  /** Solo alimentos que tienen este nutriente. */
  nutriente: z.coerce.number().int().positive().optional(),
  /** Los admins pueden ver también los dados de baja. */
  incluirInactivos: z.stringbool().optional(),
});
export type FiltroAlimentos = z.infer<typeof schemaFiltroAlimentos>;
