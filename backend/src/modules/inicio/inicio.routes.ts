import { Router } from 'express';
import { autenticar } from '../../shared/auth/middlewares.js';
import { resumenInicio } from './inicio.controller.js';

export const rutasInicio = Router();

rutasInicio.use(autenticar);
rutasInicio.get('/', resumenInicio);
