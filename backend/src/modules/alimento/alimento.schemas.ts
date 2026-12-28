import { z } from 'zod';
import { KCAL_MAXIMAS } from './alimento.entity.js';

const nutrienteDelAlimento = z.object({
  nutrienteId: z.number().int().positive(),
  cantidadPor100g: z.number('La cantidad del nutriente tiene que ser un número').min(0, 'La cantidad no puede ser negativa'),
});

const camposAlimento = z.object({
  tipoAlimentoId: z.number().int().positive(),
  variedad: z.string().trim().min(1, 'Falta la variedad').max(100),
  kcalPor100g: z
    .number('Las calorías tienen que ser un número')
    .int('Las calorías van sin decimales')
    .min(0, 'Las calorías no pueden ser negativas')
    .max(KCAL_MAXIMAS, `Las calorías no pueden pasar de ${KCAL_MAXIMAS}`),
  /** Puede ir vacío: un alimento puede no tener nutrientes cargados. */
  nutrientes: z.array(nutrienteDelAlimento),
});

const sinRepetidos = (a: { nutrientes?: { nutrienteId: number }[] }) =>
  !a.nutrientes || new Set(a.nutrientes.map((n) => n.nutrienteId)).size === a.nutrientes.length;
const mensajeRepetidos = { message: 'Hay un nutriente repetido', path: ['nutrientes'] };

export const schemaAlimento = camposAlimento.refine(sinRepetidos, mensajeRepetidos);
export const schemaModificarAlimento = camposAlimento.partial().refine(sinRepetidos, mensajeRepetidos);
export type DatosAlimento = Partial<z.infer<typeof camposAlimento>>;

export const schemaFiltroAlimentos = z.object({
  /** Busca en el nombre del tipo y en la variedad. */
  nombre: z.string().trim().optional(),
  tipoAlimento: z.coerce.number().int().positive().optional(),
  vegano: z.stringbool().optional(),
  vegetariano: z.stringbool().optional(),
  /** Solo alimentos que tienen este nutriente, de los que más tienen cada 100 g a los que menos. */
  nutriente: z.coerce.number().int().positive().optional(),
  /** Los admins pueden ver también los dados de baja. */
  incluirInactivos: z.stringbool().optional(),
});
export type FiltroAlimentos = z.infer<typeof schemaFiltroAlimentos>;
