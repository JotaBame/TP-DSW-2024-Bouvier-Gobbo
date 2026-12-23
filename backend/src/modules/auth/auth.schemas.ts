import { z } from 'zod';
import { contraseña } from '../usuario/usuario.schemas.js';

export const schemaLogin = z.object({
  email: z.email('El email no es válido').toLowerCase(),
  contraseña: z.string().min(1, 'Falta la contraseña'),
});

export const schemaCambiarContraseña = z
  .object({
    contraseñaActual: z.string().min(1, 'Falta la contraseña actual'),
    contraseñaNueva: contraseña,
  })
  .refine((d) => d.contraseñaNueva !== d.contraseñaActual, {
    message: 'La contraseña nueva tiene que ser distinta de la actual',
    path: ['contraseñaNueva'],
  });
