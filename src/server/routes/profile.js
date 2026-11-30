// Rutas del perfil del usuario autenticado (12 · Mi perfil, RF3): ver y editar nombre y contraseña.

import { Router } from 'express';
import * as profile from '../controllers/profile.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { validateProfileUpdate } from '../../shared/validation/auth.js';

export const profileRouter = Router();
profileRouter.get('/', requireAuth, profile.detail);
profileRouter.patch('/', requireAuth, validate(validateProfileUpdate), profile.update);
