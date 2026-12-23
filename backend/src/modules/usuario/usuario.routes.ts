import { Router } from 'express';
import { z } from 'zod';
import { validar } from '../../shared/http/validar.js';
import { autenticar, autorizar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/schemas-comunes.js';
import { Rol } from './usuario.entity.js';
import {
  schemaCrearUsuario,
  schemaModificarPerfil,
  schemaModificarUsuario,
  schemaReemplazarUsuario,
} from './usuario.schemas.js';
import { crear, eliminar, listar, modificar, modificarPerfil, obtener, verPerfil } from './usuario.controller.js';

export const rutasUsuarios = Router();

// Perfil propio: cualquier usuario logueado.
rutasUsuarios.get('/perfil', autenticar, verPerfil);
rutasUsuarios.patch('/perfil', autenticar, validar({ body: schemaModificarPerfil }), modificarPerfil);

// Gestión de usuarios: solo admins.
rutasUsuarios.use(autenticar, autorizar(Rol.ADMIN));
rutasUsuarios.get('/', validar({ query: z.object({ rol: z.enum(Rol).optional() }) }), listar);
rutasUsuarios.get('/:id', validar({ params: paramId }), obtener);
rutasUsuarios.post('/', validar({ body: schemaCrearUsuario }), crear);
rutasUsuarios.put('/:id', validar({ params: paramId, body: schemaReemplazarUsuario }), modificar);
rutasUsuarios.patch('/:id', validar({ params: paramId, body: schemaModificarUsuario }), modificar);
rutasUsuarios.delete('/:id', validar({ params: paramId }), eliminar);
