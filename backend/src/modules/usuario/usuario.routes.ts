import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, soloAdmin } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/schemas-comunes.js';
import {
  schemaCrearUsuario,
  schemaFiltroUsuarios,
  schemaModificarPerfil,
  schemaModificarPeso,
  schemaModificarUsuario,
  schemaReemplazarUsuario,
} from './usuario.schemas.js';
import { listarDeUsuario, obtenerDeUsuario } from '../dieta/dieta.controller.js';
import { paramDietaDeUsuario, schemaFiltroSemana } from '../dieta/dieta.schemas.js';
import {
  crear,
  eliminar,
  eliminarPeso,
  listar,
  modificar,
  modificarPerfil,
  modificarPeso,
  obtener,
  verHistorialPeso,
  verPerfil,
} from './usuario.controller.js';

export const rutasUsuarios = Router();

// Perfil propio: cualquier usuario logueado.
rutasUsuarios.get('/perfil', autenticar, verPerfil);
rutasUsuarios.patch('/perfil', autenticar, validar({ body: schemaModificarPerfil }), modificarPerfil);
rutasUsuarios.get('/perfil/historial-peso', autenticar, verHistorialPeso);
rutasUsuarios.patch('/perfil/historial-peso/:id', autenticar, validar({ params: paramId, body: schemaModificarPeso }), modificarPeso);
rutasUsuarios.delete('/perfil/historial-peso/:id', autenticar, validar({ params: paramId }), eliminarPeso);

// Gestión de usuarios: solo admins.
rutasUsuarios.use(autenticar, soloAdmin);
rutasUsuarios.get('/', validar({ query: schemaFiltroUsuarios }), listar);
rutasUsuarios.get('/:id', validar({ params: paramId }), obtener);
// El admin ve las dietas de cada usuario, solo para consultarlas.
rutasUsuarios.get('/:id/dietas', validar({ params: paramId }), listarDeUsuario);
rutasUsuarios.get('/:id/dietas/:dietaId', validar({ params: paramDietaDeUsuario, query: schemaFiltroSemana }), obtenerDeUsuario);
rutasUsuarios.post('/', validar({ body: schemaCrearUsuario }), crear);
rutasUsuarios.put('/:id', validar({ params: paramId, body: schemaReemplazarUsuario }), modificar);
rutasUsuarios.patch('/:id', validar({ params: paramId, body: schemaModificarUsuario }), modificar);
rutasUsuarios.delete('/:id', validar({ params: paramId }), eliminar);
