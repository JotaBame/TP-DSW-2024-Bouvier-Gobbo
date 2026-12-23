import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { esquemaFecha, esquemaMarcar, esquemaParamComidaDieta } from './seguimiento.schemas.js';
import { marcar, resumenDelDia } from './seguimiento.controller.js';

export const rutasSeguimiento = Router();

rutasSeguimiento.use(autenticar);
rutasSeguimiento.get('/', validar({ query: esquemaFecha }), resumenDelDia);
rutasSeguimiento.put('/:comidaDietaId', validar({ params: esquemaParamComidaDieta, body: esquemaMarcar }), marcar);
