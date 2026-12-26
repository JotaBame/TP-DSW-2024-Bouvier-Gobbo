import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { schemaFecha, schemaMarcar, schemaParamSeguimiento } from './seguimiento.schemas.js';
import { marcar, verDia } from './seguimiento.controller.js';

export const rutasSeguimiento = Router();

rutasSeguimiento.use(autenticar);
rutasSeguimiento.get('/', validar({ query: schemaFecha }), verDia);
rutasSeguimiento.put('/:seguimientoId', validar({ params: schemaParamSeguimiento, body: schemaMarcar }), marcar);
