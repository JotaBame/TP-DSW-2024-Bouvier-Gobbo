import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, autorizar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/esquemas-comunes.js';
import { Rol } from '../usuario/usuario.entity.js';
import { esquemaAlimento, esquemaFiltroAlimentos, esquemaModificarAlimento } from './alimento.schemas.js';
import { crear, eliminar, listar, modificar, obtener, reactivar } from './alimento.controller.js';

export const rutasAlimentos = Router();
const soloAdmin = autorizar(Rol.ADMIN);

rutasAlimentos.use(autenticar);
rutasAlimentos.get('/', validar({ query: esquemaFiltroAlimentos }), listar);
rutasAlimentos.get('/:id', validar({ params: paramId }), obtener);
rutasAlimentos.post('/', soloAdmin, validar({ body: esquemaAlimento }), crear);
rutasAlimentos.put('/:id', soloAdmin, validar({ params: paramId, body: esquemaAlimento }), modificar);
rutasAlimentos.patch('/:id', soloAdmin, validar({ params: paramId, body: esquemaModificarAlimento }), modificar);
rutasAlimentos.delete('/:id', soloAdmin, validar({ params: paramId }), eliminar);
rutasAlimentos.post('/:id/reactivar', soloAdmin, validar({ params: paramId }), reactivar);
