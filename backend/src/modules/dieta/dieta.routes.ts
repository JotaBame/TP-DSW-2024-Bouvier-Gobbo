import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { paramId, schemaCodigo, schemaConfirmar } from '../../shared/http/schemas-comunes.js';
import { schemaDieta, schemaFiltroSemana, schemaModificarDieta } from './dieta.schemas.js';
import { copiarPorCodigo, crear, dejarDeSeguir, eliminar, listar, modificar, obtener, obtenerSeguida, seguir } from './dieta.controller.js';

export const rutasDietas = Router();

rutasDietas.use(autenticar);
rutasDietas.get('/', listar);
// Van antes de '/:id' para que "seguida", "copiar" y "dejar-de-seguir" no se tomen como un id.
rutasDietas.get('/seguida', validar({ query: schemaFiltroSemana }), obtenerSeguida);
rutasDietas.post('/copiar', validar({ body: schemaCodigo }), copiarPorCodigo);
rutasDietas.post('/dejar-de-seguir', dejarDeSeguir);
rutasDietas.get('/:id', validar({ params: paramId, query: schemaFiltroSemana }), obtener);
rutasDietas.post('/', validar({ body: schemaDieta }), crear);
rutasDietas.post('/:id/seguir', validar({ params: paramId }), seguir);
rutasDietas.put('/:id', validar({ params: paramId, body: schemaDieta, query: schemaConfirmar }), modificar);
rutasDietas.patch('/:id', validar({ params: paramId, body: schemaModificarDieta, query: schemaConfirmar }), modificar);
rutasDietas.delete('/:id', validar({ params: paramId, query: schemaConfirmar }), eliminar);
