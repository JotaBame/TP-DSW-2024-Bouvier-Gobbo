import { z } from 'zod';

const alimentoDeLaComida = z.object({
  alimentoId: z.number().int().positive(),
  /** En la unidad del alimento: gramos, mililitros o unidades. */
  cantidadUnidad: z.number().positive('La cantidad tiene que ser mayor a 0').max(100000),
});

const camposComida = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').max(100),
  descripcion: z.string().trim().max(2000),
  alimentos: z.array(alimentoDeLaComida).min(1, 'La comida necesita al menos un alimento'),
});

const sinRepetidos = (c: { alimentos?: { alimentoId: number }[] }) =>
  !c.alimentos || new Set(c.alimentos.map((a) => a.alimentoId)).size === c.alimentos.length;
const mensajeRepetidos = { message: 'Hay un alimento repetido: sumá las cantidades en uno solo', path: ['alimentos'] };

export const esquemaComida = camposComida.refine(sinRepetidos, mensajeRepetidos);
export const esquemaModificarComida = camposComida.partial().refine(sinRepetidos, mensajeRepetidos);
export type DatosComida = Partial<z.infer<typeof camposComida>>;

/** Filtros del modelo: vegana, vegetariana, y que tenga un micro o macronutriente. */
export const esquemaFiltroComidas = z.object({
  nombre: z.string().trim().optional(),
  /** Solo comidas con todos sus alimentos veganos. */
  vegana: z.stringbool().optional(),
  /** Solo comidas con todos sus alimentos vegetarianos. */
  vegetariana: z.stringbool().optional(),
  /** Solo comidas que tienen este nutriente en alguno de sus alimentos. */
  nutriente: z.coerce.number().int().positive().optional(),
});
export type FiltroComidas = z.infer<typeof esquemaFiltroComidas>;
