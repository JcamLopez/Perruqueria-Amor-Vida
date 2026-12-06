import { Router } from 'express';
import { login, logout, me } from '../controllers/auth.controller.js';
import { autenticar } from '../middlewares/auth.middleware.js';
import { validarEntrada } from '../middlewares/validate.middleware.js';
import { loginSchema } from '../schemas/auth.schema.js';

export const authRouter = Router();

authRouter.post('/login', validarEntrada({ body: loginSchema }), login);
authRouter.post('/logout', logout);
authRouter.get('/me', autenticar, me);
