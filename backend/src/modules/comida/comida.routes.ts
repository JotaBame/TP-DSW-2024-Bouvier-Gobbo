import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/esquemas-comunes.js';
import { esquemaComida, esquemaFiltroComidas, esquemaModificarComida } from './comida.schemas.js';
import { crear, eliminar, listar, modificar, obtener } from './comida.controller.js';

export const rutasComidas = Router();

rutasComidas.use(autenticar);
rutasComidas.get('/', validar({ query: esquemaFiltroComidas }), listar);
rutasComidas.get('/:id', validar({ params: paramId }), obtener);
rutasComidas.post('/', validar({ body: esquemaComida }), crear);
rutasComidas.put('/:id', validar({ params: paramId, body: esquemaComida }), modificar);
rutasComidas.patch('/:id', validar({ params: paramId, body: esquemaModificarComida }), modificar);
rutasComidas.delete('/:id', validar({ params: paramId }), eliminar);
