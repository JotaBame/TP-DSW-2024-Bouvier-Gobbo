import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, autorizar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/schemas-comunes.js';
import { Rol } from '../usuario/usuario.entity.js';
import { schemaAlimento, schemaFiltroAlimentos, schemaModificarAlimento } from './alimento.schemas.js';
import { crear, eliminar, listar, modificar, obtener, reactivar } from './alimento.controller.js';

export const rutasAlimentos = Router();
const soloAdmin = autorizar(Rol.ADMIN);

rutasAlimentos.use(autenticar);
rutasAlimentos.get('/', validar({ query: schemaFiltroAlimentos }), listar);
rutasAlimentos.get('/:id', validar({ params: paramId }), obtener);
rutasAlimentos.post('/', soloAdmin, validar({ body: schemaAlimento }), crear);
rutasAlimentos.put('/:id', soloAdmin, validar({ params: paramId, body: schemaAlimento }), modificar);
rutasAlimentos.patch('/:id', soloAdmin, validar({ params: paramId, body: schemaModificarAlimento }), modificar);
rutasAlimentos.delete('/:id', soloAdmin, validar({ params: paramId }), eliminar);
rutasAlimentos.post('/:id/reactivar', soloAdmin, validar({ params: paramId }), reactivar);
