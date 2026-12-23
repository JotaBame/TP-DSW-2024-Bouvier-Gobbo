// Arma lo que la API devuelve de un usuario. Nunca incluye la contraseña.
import type { Usuario } from './usuario.entity.js';

export function presentarUsuario(u: Usuario) {
  return {
    id: u.id,
    nombres: u.nombres,
    apellido: u.apellido,
    email: u.email,
    sexo: u.sexo,
    nivelActividad: u.nivelActividad,
    rol: u.rol,
    peso: u.peso,
    altura: u.altura,
    fechaNacimiento: u.fechaNacimiento,
    fechaRegistro: u.fechaRegistro,
  };
}
export type UsuarioPresentado = ReturnType<typeof presentarUsuario>;
