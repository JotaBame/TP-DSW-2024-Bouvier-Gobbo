// Documentación de las rutas de usuarios: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { datos, SIN_CUERPO, type DocsDeModulo } from '../../docs/tipos.js';
import { fechaIso } from '../../shared/http/schemas-comunes.js';
import { respuestaDieta, respuestaDietaResumen } from '../dieta/dieta.docs.js';
import { NivelActividad, Sexo } from './usuario.entity.js';

export const respuestaUsuario = z
  .object({
    id: z.number(),
    nombres: z.string(),
    apellido: z.string(),
    email: z.string(),
    sexo: z.enum(Sexo),
    nivelActividad: z.enum(NivelActividad),
    esAdmin: z.boolean(),
    peso: z.number().nullable().meta({ description: 'En kg: el último del historial.' }),
    altura: z.number().meta({ description: 'En cm.' }),
    fechaNacimiento: fechaIso,
    fechaRegistro: z.iso.datetime(),
  })
  .meta({ id: 'Usuario', description: 'Nunca trae la contraseña.' });
export type RespuestaUsuario = z.infer<typeof respuestaUsuario>;

export const respuestaPeso = z
  .object({ id: z.number(), fecha: fechaIso, peso: z.number().meta({ description: 'En kg.' }) })
  .meta({ id: 'PesoDelHistorial' });
export type RespuestaPeso = z.infer<typeof respuestaPeso>;

/** Datos personales de ejemplo: también los usa el registro. */
export const ejemploPersona = {
  nombres: 'Ana',
  apellido: 'Pérez',
  sexo: Sexo.FEMENINO,
  nivelActividad: NivelActividad.MEDIO,
  peso: 62.5,
  altura: 165,
  fechaNacimiento: '1999-03-10',
};

const EMAIL_REPETIDO = 'Ya hay un usuario con ese email.';

export const docsUsuarios: DocsDeModulo = {
  grupo: 'Usuarios',
  descripcion:
    'El perfil propio y, para los admins, la gestión de usuarios. Mandar `peso` en un alta o un cambio agrega una entrada al historial con la fecha de hoy.',
  rutas: {
    'GET /perfil': { resumen: 'Tus datos.', respuestas: { 200: datos(respuestaUsuario) } },
    'PATCH /perfil': {
      resumen: 'Cambia tus datos personales.',
      detalle: 'Se mandan solo los campos que cambian. `email` y `esAdmin` no se pueden cambiar acá.',
      ejemplo: { peso: 61.8 },
      respuestas: { 200: datos(respuestaUsuario) },
    },
    'GET /perfil/historial-peso': {
      resumen: 'Tus pesos con su fecha, del más nuevo al más viejo.',
      respuestas: { 200: datos(z.array(respuestaPeso)) },
    },
    'PATCH /perfil/historial-peso/:id': {
      resumen: 'Cambia el peso o la fecha de uno de tus pesos.',
      detalle:
        'Se manda solo lo que cambia. La fecha no puede ser posterior a hoy. Si es el más nuevo, cambia tu peso actual y con él las calorías diarias de tus dietas.',
      ejemplo: { peso: 61.2 },
      respuestas: { 200: datos(respuestaPeso) },
      errores: { 400: 'No vino ni el peso ni la fecha, o la fecha es posterior a hoy.', 404: 'Ese peso no existe o no es tuyo.' },
    },
    'DELETE /perfil/historial-peso/:id': {
      resumen: 'Borra uno de tus pesos.',
      detalle: 'Si era el más nuevo, tu peso actual pasa a ser el anterior.',
      respuestas: { 204: SIN_CUERPO },
      errores: { 404: 'Ese peso no existe o no es tuyo.', 409: 'Es el único peso que tenés: se puede cambiar, pero no borrar.' },
    },
    'GET /': {
      resumen: 'Listado de usuarios.',
      detalle: 'Con `esAdmin=true`, solo los admins. Con `esAdmin=false`, solo los que no son admins.',
      respuestas: { 200: datos(z.array(respuestaUsuario)) },
    },
    'GET /:id': { resumen: 'Un usuario.', respuestas: { 200: datos(respuestaUsuario) } },
    'GET /:id/dietas': {
      resumen: 'Las dietas de un usuario, sin sus comidas.',
      detalle: 'Para que el admin vea las dietas de cada usuario. Solo las ve: no las puede cambiar.',
      respuestas: { 200: datos(z.array(respuestaDietaResumen)) },
    },
    'GET /:id/dietas/:dietaId': {
      resumen: 'Una dieta de un usuario, con su semana.',
      detalle: 'Con `dia` trae solo ese día.',
      respuestas: { 200: datos(respuestaDieta) },
      errores: { 404: 'El usuario no existe, o esa dieta no es suya.' },
    },
    'POST /': {
      resumen: 'Da de alta un usuario, que puede ser admin.',
      detalle: 'Caso de uso "Administrador se registra".',
      ejemplo: { ...ejemploPersona, email: 'ana@ejemplo.com', contraseña: 'Ejemplo123', esAdmin: true },
      respuestas: { 201: datos(respuestaUsuario) },
      errores: { 409: EMAIL_REPETIDO },
    },
    'PUT /:id': {
      resumen: 'Reemplaza todos los datos de un usuario, menos la contraseña.',
      detalle: 'Nadie puede quitarse el permiso de admin a sí mismo.',
      ejemplo: { ...ejemploPersona, email: 'ana@ejemplo.com', esAdmin: false },
      respuestas: { 200: datos(respuestaUsuario) },
      errores: { 409: EMAIL_REPETIDO },
    },
    'PATCH /:id': {
      resumen: 'Cambia algunos datos de un usuario.',
      detalle: 'Nadie puede quitarse el permiso de admin a sí mismo.',
      ejemplo: { nivelActividad: NivelActividad.ALTO },
      respuestas: { 200: datos(respuestaUsuario) },
      errores: { 409: EMAIL_REPETIDO },
    },
    'DELETE /:id': {
      resumen: 'Borra un usuario.',
      detalle: 'También se borran sus comidas, sus dietas, sus seguimientos y su historial de peso. Nadie puede borrarse a sí mismo.',
      respuestas: { 204: SIN_CUERPO },
    },
  },
};
