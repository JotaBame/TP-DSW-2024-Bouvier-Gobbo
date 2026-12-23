import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { esquemaDesmarcar, esquemaFecha, esquemaMarcar } from './seguimiento.schemas.js';
import { desmarcarConsumida, marcarConsumida, resumenDelDia } from './seguimiento.controller.js';

export const rutasSeguimiento = Router();

rutasSeguimiento.use(autenticar);
rutasSeguimiento.get('/', validar({ query: esquemaFecha }), resumenDelDia);
rutasSeguimiento.post('/consumidas', validar({ body: esquemaMarcar }), marcarConsumida);
rutasSeguimiento.delete('/consumidas/:comidaDietaId', validar({ params: esquemaDesmarcar, query: esquemaFecha }), desmarcarConsumida);
