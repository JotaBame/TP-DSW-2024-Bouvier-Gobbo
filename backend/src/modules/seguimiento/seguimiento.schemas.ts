import { z } from 'zod';
import { fechaIso } from '../../shared/http/esquemas-comunes.js';

/** El front manda la fecha local del usuario; si no la manda, se usa la de Argentina. */
export const esquemaFecha = z.object({ fecha: fechaIso.optional() });

export const esquemaParamComidaDieta = z.object({ comidaDietaId: z.coerce.number().int().positive() });

export const esquemaMarcar = z.object({ consumida: z.boolean() });
