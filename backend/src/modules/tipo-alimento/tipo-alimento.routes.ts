import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, autenticarSiHayToken, soloAdmin } from '../../shared/auth/middlewares.js';
import { paramId, schemaConfirmar } from '../../shared/http/schemas-comunes.js';
import { schemaFiltroTiposAlimento, schemaModificarTipoAlimento, schemaTipoAlimento } from './tipo-alimento.schemas.js';
import { crear, eliminar, listar, modificar, obtener, reactivar } from './tipo-alimento.controller.js';

export const rutasTiposAlimento = Router();

// Ver no pide cuenta: cualquiera puede consultarlos desde la página.
rutasTiposAlimento.get('/', autenticarSiHayToken, validar({ query: schemaFiltroTiposAlimento }), listar);
rutasTiposAlimento.get('/:id', autenticarSiHayToken, validar({ params: paramId }), obtener);

rutasTiposAlimento.use(autenticar);
rutasTiposAlimento.post('/', soloAdmin, validar({ body: schemaTipoAlimento }), crear);
rutasTiposAlimento.put('/:id', soloAdmin, validar({ params: paramId, body: schemaTipoAlimento, query: schemaConfirmar }), modificar);
rutasTiposAlimento.patch('/:id', soloAdmin, validar({ params: paramId, body: schemaModificarTipoAlimento, query: schemaConfirmar }), modificar);
rutasTiposAlimento.delete('/:id', soloAdmin, validar({ params: paramId }), eliminar);
rutasTiposAlimento.post('/:id/reactivar', soloAdmin, validar({ params: paramId }), reactivar);
