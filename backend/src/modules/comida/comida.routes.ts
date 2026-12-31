import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { paramId, schemaCodigo, schemaConfirmar } from '../../shared/http/schemas-comunes.js';
import { schemaComida, schemaFiltroComidas, schemaModificarComida } from './comida.schemas.js';
import { avisos, copiarPorCodigo, crear, eliminar, listar, modificar, obtener } from './comida.controller.js';

export const rutasComidas = Router();

rutasComidas.use(autenticar);
rutasComidas.get('/', validar({ query: schemaFiltroComidas }), listar);
// Aviso de alimentos que el admin cambió (va antes de /:id).
rutasComidas.get('/avisos', avisos);
rutasComidas.post('/copiar', validar({ body: schemaCodigo }), copiarPorCodigo);
rutasComidas.get('/:id', validar({ params: paramId }), obtener);
rutasComidas.post('/', validar({ body: schemaComida }), crear);
rutasComidas.put('/:id', validar({ params: paramId, body: schemaComida, query: schemaConfirmar }), modificar);
rutasComidas.patch('/:id', validar({ params: paramId, body: schemaModificarComida, query: schemaConfirmar }), modificar);
rutasComidas.delete('/:id', validar({ params: paramId }), eliminar);
