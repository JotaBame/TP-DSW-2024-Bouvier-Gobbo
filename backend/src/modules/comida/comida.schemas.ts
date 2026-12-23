import { z } from 'zod';

const alimentoDeLaComida = z.object({
  alimentoId: z.number().int().positive(),
  /** En la unidad del alimento: gramos, mililitros o unidades. */
  cantidad: z.number().positive('La cantidad tiene que ser mayor a 0').max(100000),
});

const camposComida = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').max(100),
  descripcion: z.string().trim().max(2000).nullable().optional(),
  alimentos: z.array(alimentoDeLaComida).min(1, 'La comida necesita al menos un alimento'),
});

const sinRepetidos = (c: { alimentos?: { alimentoId: number }[] }) =>
  !c.alimentos || new Set(c.alimentos.map((a) => a.alimentoId)).size === c.alimentos.length;
const mensajeRepetidos = { message: 'Hay un alimento repetido: sumá las cantidades en uno solo', path: ['alimentos'] };

export const esquemaComida = camposComida.refine(sinRepetidos, mensajeRepetidos);
export const esquemaModificarComida = camposComida.partial().refine(sinRepetidos, mensajeRepetidos);
export type DatosComida = Partial<z.infer<typeof camposComida>>;

export const esquemaFiltroComidas = z.object({ nombre: z.string().trim().optional() });
