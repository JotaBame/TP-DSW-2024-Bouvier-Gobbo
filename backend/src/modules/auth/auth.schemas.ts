import { z } from 'zod';

export const esquemaLogin = z.object({
  email: z.email('El email no es válido').toLowerCase(),
  password: z.string().min(1, 'Falta la contraseña'),
});

export const esquemaCambiarPassword = z.object({
  passwordActual: z.string().min(1),
  passwordNueva: z.string().min(8).max(72),
});
