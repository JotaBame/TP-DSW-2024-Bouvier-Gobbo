// Documentación de las rutas de registro y login: qué hace y qué devuelve cada una (ver src/docs).
import { z } from 'zod';
import { datos, SIN_CUERPO, type DocsDeModulo } from '../../docs/tipos.js';
import { ejemploPersona, respuestaUsuario } from '../usuario/usuario.docs.js';

export const respuestaSesion = z
  .object({
    token: z.string().meta({ description: 'JWT para el encabezado `Authorization: Bearer <token>`.' }),
    usuario: respuestaUsuario,
  })
  .meta({ id: 'Sesion' });
export type RespuestaSesion = z.infer<typeof respuestaSesion>;

export const docsAuth: DocsDeModulo = {
  grupo: 'Auth',
  descripcion: 'Registro, inicio de sesión y contraseña.',
  rutas: {
    'POST /registro': {
      resumen: 'Crea tu cuenta e inicia sesión.',
      detalle: 'Caso de uso "Usuario se registra". El `peso` queda en el historial. Nunca crea admins.',
      ejemplo: { ...ejemploPersona, email: 'ana@ejemplo.com', contraseña: 'Ejemplo123' },
      respuestas: { 201: datos(respuestaSesion) },
      errores: { 409: 'Ya hay un usuario con ese email.' },
    },
    'POST /login': {
      resumen: 'Inicia sesión.',
      detalle: 'Copiá el `token` de la respuesta y pegalo en **Authorize** para probar las rutas que piden cuenta.',
      ejemplo: { email: 'ana@ejemplo.com', contraseña: 'Ejemplo123' },
      respuestas: { 200: datos(respuestaSesion) },
      errores: { 401: 'El email o la contraseña son incorrectos.' },
    },
    'GET /yo': { resumen: 'El usuario del token.', respuestas: { 200: datos(respuestaUsuario) } },
    'PUT /contrasena': {
      resumen: 'Cambia tu contraseña.',
      detalle: 'La nueva tiene que ser distinta de la actual.',
      ejemplo: { contraseñaActual: 'Ejemplo123', contraseñaNueva: 'Ejemplo456' },
      respuestas: { 204: SIN_CUERPO },
      errores: { 400: 'La contraseña actual no es correcta.' },
    },
  },
};
