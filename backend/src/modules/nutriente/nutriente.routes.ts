import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, autenticarSiHayToken, soloAdmin } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/schemas-comunes.js';
import { schemaEliminarNutriente, schemaFiltroNutrientes, schemaModificarNutriente, schemaNutriente } from './nutriente.schemas.js';
import { alimentosQueLoUsan, crear, eliminar, listar, modificar, obtener } from './nutriente.controller.js';

export const rutasNutrientes = Router();

// Ver no pide cuenta: cualquiera puede consultarlos desde la página.
rutasNutrientes.get('/', autenticarSiHayToken, validar({ query: schemaFiltroNutrientes }), listar);
rutasNutrientes.get('/:id', autenticarSiHayToken, validar({ params: paramId }), obtener);

rutasNutrientes.use(autenticar);
rutasNutrientes.get('/:id/alimentos', soloAdmin, validar({ params: paramId }), alimentosQueLoUsan);
rutasNutrientes.post('/', soloAdmin, validar({ body: schemaNutriente }), crear);
rutasNutrientes.put('/:id', soloAdmin, validar({ params: paramId, body: schemaNutriente }), modificar);
rutasNutrientes.patch('/:id', soloAdmin, validar({ params: paramId, body: schemaModificarNutriente }), modificar);
rutasNutrientes.delete('/:id', soloAdmin, validar({ params: paramId, query: schemaEliminarNutriente }), eliminar);
