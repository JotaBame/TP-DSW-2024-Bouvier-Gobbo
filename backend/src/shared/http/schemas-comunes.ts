import { z } from 'zod';

/** Parámetro :id de la URL: entero positivo. */
export const paramId = z.object({ id: z.coerce.number().int().positive('El id tiene que ser un número positivo') });
export type ParamId = z.infer<typeof paramId>;

/** Fecha en formato AAAA-MM-DD. El usuario la ve y la escribe como DD/MM/AAAA: el front la convierte. */
export const fechaIso = z.iso.date('La fecha no es válida');

/** Hora en formato HH:MM (24 h). */
export const horaHHMM = z
  .string()
  .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora tiene que tener el formato HH:MM')
  .meta({ description: 'HH:MM, de 24 horas.' });

/**
 * Para cambios que alteran datos de días pasados (por ejemplo, editar una comida que ya se marcó como consumida):
 * la API responde 409 con un aviso, y el front repite el pedido con ?confirmar=true si el usuario acepta.
 */
export const schemaConfirmar = z.object({ confirmar: z.stringbool().optional() });
export type Confirmar = z.infer<typeof schemaConfirmar>;

/** Código para compartir una comida o dieta: lleva adentro la comida o la dieta entera (ver codigo-compartir.ts). */
export const schemaCodigo = z.object({
  codigo: z
    .string()
    .trim()
    .min(1, 'Falta el código')
    .max(20000, 'El código es demasiado largo')
    .meta({ description: 'El código entero: empieza con C1. (comida) o D1. (dieta) y distingue mayúsculas.' }),
});

/** Número de página de un listado, empieza en 1. */
export const schemaPagina = z.coerce
  .number('La página tiene que ser un número')
  .int('La página va sin decimales')
  .min(1, 'La página empieza en 1')
  .default(1)
  .meta({ description: 'Empieza en 1. Cada página trae hasta 20.' });
