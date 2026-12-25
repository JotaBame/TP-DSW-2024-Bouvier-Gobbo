import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { schemaFecha, schemaMarcar, schemaParamComidaDieta } from './seguimiento.schemas.js';
import { marcar, resumenDelDiaActual } from './seguimiento.controller.js';

export const rutasSeguimiento = Router();

rutasSeguimiento.use(autenticar);
rutasSeguimiento.get('/', validar({ query: schemaFecha }), resumenDelDiaActual);
rutasSeguimiento.put('/:comidaDietaId', validar({ params: schemaParamComidaDieta, body: schemaMarcar }), marcar);
