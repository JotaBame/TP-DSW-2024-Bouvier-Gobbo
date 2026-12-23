// Arma lo que la API devuelve de un usuario. Nunca incluye el hash de la contraseña.
import type { Usuario } from './usuario.entity.js';
import { caloriasDiarias } from '../calorias/calorias.js';
import { hoyIso } from '../../shared/fechas.js';

export function presentarUsuario(u: Usuario) {
  return {
    id: u.id,
    nombres: u.nombres,
    apellido: u.apellido,
    email: u.email,
    rol: u.rol,
    sexo: u.sexo,
    nivelActividad: u.nivelActividad,
    peso: u.peso,
    altura: u.altura,
    fechaNacimiento: u.fechaNacimiento,
    fechaRegistro: u.creadoEn,
    caloriasDiarias: caloriasDiarias(u, hoyIso()),
  };
}
export type UsuarioPresentado = ReturnType<typeof presentarUsuario>;
