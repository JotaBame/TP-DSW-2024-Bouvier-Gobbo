import { z } from 'zod';
import { NivelActividad, Rol, Sexo } from './usuario.entity.js';
import { fechaIso } from '../../shared/http/esquemas-comunes.js';

/** Límites de las contraseñas. 72 es el máximo que bcrypt tiene en cuenta. */
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 72;

export const password = z
  .string()
  .min(PASSWORD_MIN, `La contraseña tiene que tener al menos ${PASSWORD_MIN} caracteres`)
  .max(PASSWORD_MAX, `La contraseña puede tener hasta ${PASSWORD_MAX} caracteres`);

/** Datos personales que se usan para calcular las calorías diarias. */
const datosPersonales = {
  nombres: z.string().trim().min(1, 'Falta el nombre').max(80),
  apellido: z.string().trim().min(1, 'Falta el apellido').max(80),
  sexo: z.enum(Sexo),
  nivelActividad: z.enum(NivelActividad),
  peso: z.number().positive().max(500, 'El peso va en kg'),
  altura: z.number().int().min(50).max(260, 'La altura va en cm'),
  fechaNacimiento: fechaIso,
};

/** Registro público: siempre crea un usuario común. */
export const esquemaRegistro = z.object({
  ...datosPersonales,
  email: z.email('El email no es válido').toLowerCase(),
  password,
});
export type DatosRegistro = z.infer<typeof esquemaRegistro>;

/** Alta hecha por un admin: puede elegir el rol (así se crean los otros admins). */
export const esquemaCrearUsuario = esquemaRegistro.extend({ rol: z.enum(Rol) });
export type DatosCrearUsuario = z.infer<typeof esquemaCrearUsuario>;

/** PUT: todos los datos (menos la contraseña, que tiene su propio cambio). */
export const esquemaReemplazarUsuario = esquemaCrearUsuario.omit({ password: true });
/** PATCH: cualquier subconjunto. */
export const esquemaModificarUsuario = esquemaReemplazarUsuario.partial();

/** El propio usuario modifica su perfil: no puede cambiarse el rol. */
export const esquemaModificarPerfil = z.object(datosPersonales).partial();
