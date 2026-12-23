import { z } from 'zod';
import { UnidadAlimento } from './alimento.entity.js';

const nutrienteDelAlimento = z.object({
  nutrienteId: z.number().int().positive(),
  cantidadPorBase: z.number().min(0, 'La cantidad no puede ser negativa'),
});

const camposAlimento = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').max(100),
  marca: z.string().trim().min(1, 'Falta la marca').max(80),
  unidadMedida: z.enum(UnidadAlimento),
  kcalPorBase: z.number().min(0, 'Las calorías no pueden ser negativas').max(10000),
  esVegetariano: z.boolean(),
  esVegano: z.boolean(),
  imagenUrl: z.url('El link de la imagen no es válido').nullable().optional(),
  nutrientes: z.array(nutrienteDelAlimento),
});

/** Reglas que cruzan campos. Se aplican igual en POST, PUT y PATCH. */
function reglasAlimento<T extends z.ZodType<Partial<z.infer<typeof camposAlimento>>>>(esquema: T) {
  return esquema
    .refine((a) => !(a.esVegano && a.esVegetariano === false), {
      message: 'Un alimento vegano también es vegetariano',
      path: ['esVegetariano'],
    })
    .refine((a) => !a.nutrientes || new Set(a.nutrientes.map((n) => n.nutrienteId)).size === a.nutrientes.length, {
      message: 'Hay un nutriente repetido',
      path: ['nutrientes'],
    });
}

export const esquemaAlimento = reglasAlimento(camposAlimento);
export const esquemaModificarAlimento = reglasAlimento(camposAlimento.partial());
export type DatosAlimento = Partial<z.infer<typeof camposAlimento>>;

export const esquemaFiltroAlimentos = z.object({
  nombre: z.string().trim().optional(),
  marca: z.string().trim().optional(),
  vegano: z.stringbool().optional(),
  vegetariano: z.stringbool().optional(),
  /** Solo alimentos que tienen este nutriente. */
  nutriente: z.coerce.number().int().positive().optional(),
  /** Los admins pueden ver también los dados de baja. */
  incluirInactivos: z.stringbool().optional(),
});
export type FiltroAlimentos = z.infer<typeof esquemaFiltroAlimentos>;
