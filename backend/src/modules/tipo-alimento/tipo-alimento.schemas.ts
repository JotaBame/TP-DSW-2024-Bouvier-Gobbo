import { z } from 'zod';
import { schemaPagina } from '../../shared/http/schemas-comunes.js';
import { UnidadAlimento } from './tipo-alimento.entity.js';

/** Tope de la porción de referencia, en g o ml. */
const PORCION_MAXIMA = 10000;

const camposTipoAlimento = z.object({
  nombre: z.string().trim().min(1, 'Falta el nombre').max(100),
  unidadMedida: z.enum(UnidadAlimento),
  /** Si no viene, 100. En los alimentos por unidad: lo que pesa una unidad en gramos. */
  porcionReferencia: z
    .number('La porción tiene que ser un número')
    .positive('La porción tiene que ser mayor a 0')
    .max(PORCION_MAXIMA, `La porción no puede pasar de ${PORCION_MAXIMA}`)
    .optional(),
  esVegetariano: z.boolean(),
  esVegano: z.boolean(),
});

/** Un alimento vegano también es vegetariano. Se aplica igual en POST, PUT y PATCH. */
function reglasTipo<T extends z.ZodType<Partial<z.infer<typeof camposTipoAlimento>>>>(schema: T) {
  return schema.refine((t) => !(t.esVegano && t.esVegetariano === false), {
    message: 'Un alimento vegano también es vegetariano',
    path: ['esVegetariano'],
  });
}

export const schemaTipoAlimento = reglasTipo(camposTipoAlimento);
export const schemaModificarTipoAlimento = reglasTipo(camposTipoAlimento.partial());
export type DatosTipoAlimento = Partial<z.infer<typeof camposTipoAlimento>>;

export const schemaFiltroTiposAlimento = z.object({
  nombre: z.string().trim().optional(),
  vegano: z.stringbool().optional(),
  vegetariano: z.stringbool().optional(),
  /** Los admins pueden ver también los dados de baja. */
  incluirInactivos: z.stringbool().optional(),
  /** Sin orden, del que mejor coincide al que peor. Con orden, por nombre (siempre con los que coinciden por el nombre del tipo primero). */
  orden: z.enum(['asc', 'desc'], 'El orden es asc o desc').optional(),
  pagina: schemaPagina,
});
export type FiltroTiposAlimento = z.infer<typeof schemaFiltroTiposAlimento>;

