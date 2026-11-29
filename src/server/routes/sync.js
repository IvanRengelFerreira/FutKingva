// Rutas de sincronización manual con football-data.org (20 · Administración). Solo administradores.
// La automática periódica está en sync/scheduler.js.

import { Router } from 'express';
import * as sync from '../controllers/sync.js';
import { requireRole } from '../middleware/auth.js';

export const syncRouter = Router();
syncRouter.get('/', requireRole('admin'), sync.list);
syncRouter.post('/:resource', requireRole('admin'), sync.run);
