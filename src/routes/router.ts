import { Hono } from 'hono';
import { authRoutes, meRoutes } from '../features/auth/auth.routes';
import { leadsRoutes } from '../features/leads/leads.routes';
import { storesRoutes } from '../features/stores/stores.routes';
import { uploadsRoutes } from '../features/uploads/uploads.routes';
import { healthRoutes } from './health.routes';

export const router = new Hono();

router.route('/auth', authRoutes);
router.route('/me', meRoutes);
router.route('/stores', storesRoutes);
router.route('/leads', leadsRoutes);
router.route('/uploads', uploadsRoutes);
router.route('/health', healthRoutes);
