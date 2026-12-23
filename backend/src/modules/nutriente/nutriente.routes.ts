import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, autorizar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/esquemas-comunes.js';
import { Rol } from '../usuario/usuario.entity.js';
import { esquemaFiltroNutrientes, esquemaModificarNutriente, esquemaNutriente } from './nutriente.schemas.js';
import { crear, eliminar, listar, modificar, obtener } from './nutriente.controller.js';

export const rutasNutrientes = Router();
const soloAdmin = autorizar(Rol.ADMIN);

rutasNutrientes.use(autenticar);
rutasNutrientes.get('/', validar({ query: esquemaFiltroNutrientes }), listar);
rutasNutrientes.get('/:id', validar({ params: paramId }), obtener);
rutasNutrientes.post('/', soloAdmin, validar({ body: esquemaNutriente }), crear);
rutasNutrientes.put('/:id', soloAdmin, validar({ params: paramId, body: esquemaNutriente }), modificar);
rutasNutrientes.patch('/:id', soloAdmin, validar({ params: paramId, body: esquemaModificarNutriente }), modificar);
rutasNutrientes.delete('/:id', soloAdmin, validar({ params: paramId }), eliminar);
