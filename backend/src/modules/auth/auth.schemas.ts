import { z } from 'zod';
import { contraseña } from '../usuario/usuario.schemas.js';

export const esquemaLogin = z.object({
  email: z.email('El email no es válido').toLowerCase(),
  contraseña: z.string().min(1, 'Falta la contraseña'),
});

export const esquemaCambiarContraseña = z.object({
  contraseñaActual: z.string().min(1, 'Falta la contraseña actual'),
  contraseñaNueva: contraseña,
});
