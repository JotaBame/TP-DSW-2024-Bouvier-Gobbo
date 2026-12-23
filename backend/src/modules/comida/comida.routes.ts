import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/schemas-comunes.js';
import { schemaComida, schemaFiltroComidas, schemaModificarComida } from './comida.schemas.js';
import { crear, eliminar, listar, modificar, obtener } from './comida.controller.js';

export const rutasComidas = Router();

rutasComidas.use(autenticar);
rutasComidas.get('/', validar({ query: schemaFiltroComidas }), listar);
rutasComidas.get('/:id', validar({ params: paramId }), obtener);
rutasComidas.post('/', validar({ body: schemaComida }), crear);
rutasComidas.put('/:id', validar({ params: paramId, body: schemaComida }), modificar);
rutasComidas.patch('/:id', validar({ params: paramId, body: schemaModificarComida }), modificar);
rutasComidas.delete('/:id', validar({ params: paramId }), eliminar);
