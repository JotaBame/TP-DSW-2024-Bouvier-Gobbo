import { z } from 'zod';
import { fechaIso } from '../../shared/http/schemas-comunes.js';

/** El front manda la fecha local del usuario; si no la manda, se usa la de hoy en su zona horaria. */
export const schemaFecha = z.object({ fecha: fechaIso.optional() });

export const schemaParamSeguimiento = z.object({ seguimientoId: z.coerce.number().int().positive() });

/** true = cumplido; false = vuelve a pendiente (si se equivocó). */
export const schemaMarcar = z.object({ consumida: z.boolean() });
