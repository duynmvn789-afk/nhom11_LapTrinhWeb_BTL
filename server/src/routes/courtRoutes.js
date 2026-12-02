import { Router } from 'express';
import {
  createCourt,
  deleteCourt,
  getCourtById,
  listCourts,
  updateCourt,
  updateCourtStatus,
} from '../controllers/courtController.js';
import { requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', listCourts);
router.get('/:id', getCourtById);
router.post('/', requireRole('owner'), createCourt);
router.put('/:id', requireRole('owner'), updateCourt);
router.patch('/:id/status', requireRole('owner'), updateCourtStatus);
router.delete('/:id', requireRole('owner'), deleteCourt);

export default router;
