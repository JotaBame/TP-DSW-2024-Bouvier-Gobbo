import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, soloAdmin } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/schemas-comunes.js';
import {
  schemaCrearUsuario,
  schemaFiltroUsuarios,
  schemaModificarPerfil,
  schemaModificarUsuario,
  schemaReemplazarUsuario,
} from './usuario.schemas.js';
import { crear, eliminar, listar, modificar, modificarPerfil, obtener, verHistorialPeso, verPerfil } from './usuario.controller.js';

export const rutasUsuarios = Router();

// Perfil propio: cualquier usuario logueado.
rutasUsuarios.get('/perfil', autenticar, verPerfil);
rutasUsuarios.patch('/perfil', autenticar, validar({ body: schemaModificarPerfil }), modificarPerfil);
rutasUsuarios.get('/perfil/historial-peso', autenticar, verHistorialPeso);

// Gestión de usuarios: solo admins.
rutasUsuarios.use(autenticar, soloAdmin);
rutasUsuarios.get('/', validar({ query: schemaFiltroUsuarios }), listar);
rutasUsuarios.get('/:id', validar({ params: paramId }), obtener);
rutasUsuarios.post('/', validar({ body: schemaCrearUsuario }), crear);
rutasUsuarios.put('/:id', validar({ params: paramId, body: schemaReemplazarUsuario }), modificar);
rutasUsuarios.patch('/:id', validar({ params: paramId, body: schemaModificarUsuario }), modificar);
rutasUsuarios.delete('/:id', validar({ params: paramId }), eliminar);
