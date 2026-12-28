// Arma lo que la API devuelve de un usuario. Nunca incluye la contraseña.
import type { Usuario } from './usuario.entity.js';
import type { RespuestaUsuario } from './usuario.docs.js';

/** "peso" es el actual (el último del historial). */
export function presentarUsuario(u: Usuario, peso: number | null): RespuestaUsuario {
  return {
    id: u.id,
    nombres: u.nombres,
    apellido: u.apellido,
    email: u.email,
    sexo: u.sexo,
    nivelActividad: u.nivelActividad,
    esAdmin: u.esAdmin,
    peso,
    altura: u.altura,
    fechaNacimiento: u.fechaNacimiento,
    fechaRegistro: u.fechaRegistro.toISOString(),
  };
}
