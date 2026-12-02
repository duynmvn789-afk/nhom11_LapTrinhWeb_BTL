import { Router } from 'express';
import { getOwnerStats } from '../controllers/statsController.js';
import { requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/owner', requireRole('owner'), getOwnerStats);

export default router;
