import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { esquemaRegistro } from '../usuario/usuario.schemas.js';
import { esquemaCambiarContraseña, esquemaLogin } from './auth.schemas.js';
import { cambiarContraseña, iniciarSesion, quienSoy, registrar } from './auth.controller.js';

export const rutasAuth = Router();

rutasAuth.post('/registro', validar({ body: esquemaRegistro }), registrar);
rutasAuth.post('/login', validar({ body: esquemaLogin }), iniciarSesion);
rutasAuth.get('/yo', autenticar, quienSoy);
rutasAuth.put('/contrasena', autenticar, validar({ body: esquemaCambiarContraseña }), cambiarContraseña);
