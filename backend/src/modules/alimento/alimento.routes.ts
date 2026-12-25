import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar, autenticarSiHayToken, autorizar } from '../../shared/auth/middlewares.js';
import { paramId } from '../../shared/http/schemas-comunes.js';
import { Rol } from '../usuario/usuario.entity.js';
import { schemaAlimento, schemaFiltroAlimentos, schemaModificarAlimento } from './alimento.schemas.js';
import { crear, eliminar, listar, modificar, obtener, reactivar } from './alimento.controller.js';

export const rutasAlimentos = Router();
const soloAdmin = autorizar(Rol.ADMIN);

// Ver alimentos no pide cuenta: cualquiera puede buscarlos desde la página.
rutasAlimentos.get('/', autenticarSiHayToken, validar({ query: schemaFiltroAlimentos }), listar);
rutasAlimentos.get('/:id', autenticarSiHayToken, validar({ params: paramId }), obtener);

// Cargar, cambiar y dar de baja: solo admins.
rutasAlimentos.use(autenticar);
rutasAlimentos.post('/', soloAdmin, validar({ body: schemaAlimento }), crear);
rutasAlimentos.put('/:id', soloAdmin, validar({ params: paramId, body: schemaAlimento }), modificar);
rutasAlimentos.patch('/:id', soloAdmin, validar({ params: paramId, body: schemaModificarAlimento }), modificar);
rutasAlimentos.delete('/:id', soloAdmin, validar({ params: paramId }), eliminar);
rutasAlimentos.post('/:id/reactivar', soloAdmin, validar({ params: paramId }), reactivar);
