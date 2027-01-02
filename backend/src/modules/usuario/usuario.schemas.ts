import { z } from 'zod';
import { NivelActividad, Sexo } from './usuario.entity.js';
import { fechaIso } from '../../shared/http/schemas-comunes.js';

/** Límites de las contraseñas. 72 es el máximo que bcrypt tiene en cuenta. */
const CONTRASEÑA_MIN = 8;
const CONTRASEÑA_MAX = 72;

/** Peso mínimo y máximo de un usuario, en kg. */
const PESO_MIN = 20;
const PESO_MAX = 500;

/** Para que no sea fácil de adivinar: largo mínimo, mayúscula, minúscula y número. */
export const contraseña = z
  .string('La contraseña tiene que ser texto')
  .min(CONTRASEÑA_MIN, `La contraseña tiene que tener al menos ${CONTRASEÑA_MIN} caracteres`)
  .max(CONTRASEÑA_MAX, `La contraseña puede tener hasta ${CONTRASEÑA_MAX} caracteres`)
  .regex(/[a-z]/, 'La contraseña tiene que tener al menos una minúscula')
  .regex(/[A-Z]/, 'La contraseña tiene que tener al menos una mayúscula')
  .regex(/[0-9]/, 'La contraseña tiene que tener al menos un número')
  .meta({ description: 'Con al menos una mayúscula, una minúscula y un número.' });

/** Peso en kg, el mismo límite para el registro, el perfil y el historial. */
const peso = z
  .number('El peso tiene que ser un número')
  .min(PESO_MIN, `El peso mínimo es ${PESO_MIN} kg`)
  .max(PESO_MAX, `El peso va en kg: el máximo es ${PESO_MAX}`);

/** Datos personales del usuario. */
const datosPersonales = {
  nombres: z.string().trim().min(1, 'Falta el nombre').max(80),
  apellido: z.string().trim().min(1, 'Falta el apellido').max(80),
  sexo: z.enum(Sexo),
  nivelActividad: z.enum(NivelActividad),
  /** Se guarda en historialPesoUsuario con la fecha de hoy. */
  peso,
  altura: z.number('La altura tiene que ser un número').int('La altura va en cm, sin decimales').min(50, 'La altura va en cm').max(260, 'La altura va en cm'),
  fechaNacimiento: fechaIso,
};

/** Registro público: siempre crea un usuario común. */
export const schemaRegistro = z.object({
  ...datosPersonales,
  email: z.email('El email no es válido').toLowerCase(),
  contraseña,
});
export type DatosRegistro = z.infer<typeof schemaRegistro>;

/** Alta hecha por un admin: puede decidir si es admin (así se crean los otros admins). */
export const schemaCrearUsuario = schemaRegistro.extend({ esAdmin: z.boolean() });
export type DatosCrearUsuario = z.infer<typeof schemaCrearUsuario>;

/** PUT: todos los datos (menos la contraseña, que tiene su propio cambio). */
export const schemaReemplazarUsuario = schemaCrearUsuario.omit({ contraseña: true });
/** PATCH: cualquier subconjunto. */
export const schemaModificarUsuario = schemaReemplazarUsuario.partial();

/** El propio usuario modifica su perfil: no puede hacerse admin. */
export const schemaModificarPerfil = z.object(datosPersonales).partial();

/** Listado de usuarios: opcionalmente solo admins o solo no admins. */
export const schemaFiltroUsuarios = z.object({ esAdmin: z.stringbool().optional() });

/** Cambiar una entrada del historial de peso propio: el peso, la fecha o los dos. */
export const schemaModificarPeso = z
  .object({ peso: peso.optional(), fecha: fechaIso.optional() })
  .refine((d) => d.peso !== undefined || d.fecha !== undefined, { message: 'Mandá el peso, la fecha o los dos' });
export type DatosModificarPeso = z.infer<typeof schemaModificarPeso>;
