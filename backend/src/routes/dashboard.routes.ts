import { Router } from 'express';
import { authenticate } from '../middleware/auth';
import { getDashboardMetrics } from '../controllers/dashboard.controller';

const router = Router();

router.get('/metrics', authenticate, getDashboardMetrics);

export default router;
