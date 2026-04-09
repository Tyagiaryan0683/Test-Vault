import { Router } from 'express';
import authRoutes from './auth.routes.js';
import orgRoutes from './organization.routes.js';
import coreRoutes from './core.routes.js';
import dashRoutes from './dashboard.routes.js';

const router = Router();

router.use('/auth', authRoutes);
router.use('/organizations', orgRoutes);
router.use('/', coreRoutes);
router.use('/', dashRoutes);

export default router;
