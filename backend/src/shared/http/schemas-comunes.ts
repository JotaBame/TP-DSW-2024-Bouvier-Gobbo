import { z } from 'zod';

/** Parámetro :id de la URL: entero positivo. */
export const paramId = z.object({ id: z.coerce.number().int().positive('El id tiene que ser un número positivo') });
export type ParamId = z.infer<typeof paramId>;

/** Fecha en formato AAAA-MM-DD. El usuario la ve y la escribe como DD/MM/AAAA: el front la convierte. */
export const fechaIso = z.iso.date('La fecha no es válida');

/** Hora en formato HH:MM (24 h). */
export const horaHHMM = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'La hora tiene que tener el formato HH:MM');
