import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/esquemas-comunes.js';
import { esquemaDieta, esquemaFiltroSemana, esquemaModificarDieta } from './dieta.schemas.js';
import { crear, eliminar, listar, modificar, obtener, obtenerVigente } from './dieta.controller.js';

export const rutasDietas = Router();

rutasDietas.use(autenticar);
rutasDietas.get('/', listar);
// Va antes de '/:id' para que "vigente" no se tome como un id.
rutasDietas.get('/vigente', validar({ query: esquemaFiltroSemana }), obtenerVigente);
rutasDietas.get('/:id', validar({ params: paramId, query: esquemaFiltroSemana }), obtener);
rutasDietas.post('/', validar({ body: esquemaDieta }), crear);
rutasDietas.put('/:id', validar({ params: paramId, body: esquemaDieta }), modificar);
rutasDietas.patch('/:id', validar({ params: paramId, body: esquemaModificarDieta }), modificar);
rutasDietas.delete('/:id', validar({ params: paramId }), eliminar);
