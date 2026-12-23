import { Router } from 'express';
import { validar } from '../../shared/http/validar.js';
import { autenticar } from '../../shared/auth/middlewares.js';
import { schemaRegistro } from '../usuario/usuario.schemas.js';
import { schemaCambiarContraseña, schemaLogin } from './auth.schemas.js';
import { cambiarContraseña, iniciarSesion, quienSoy, registrar } from './auth.controller.js';

export const rutasAuth = Router();

rutasAuth.post('/registro', validar({ body: schemaRegistro }), registrar);
rutasAuth.post('/login', validar({ body: schemaLogin }), iniciarSesion);
rutasAuth.get('/yo', autenticar, quienSoy);
rutasAuth.put('/contrasena', autenticar, validar({ body: schemaCambiarContraseña }), cambiarContraseña);
