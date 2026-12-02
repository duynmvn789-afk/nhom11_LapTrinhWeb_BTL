import { Router } from 'express';
import {
  createReview,
  deleteReview,
  getCourtReviews,
  updateReview,
} from '../controllers/reviewController.js';
import { requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/court/:courtId', getCourtReviews);
router.post('/', requireAuth, createReview);
router.put('/:id', requireAuth, updateReview);
router.delete('/:id', requireAuth, deleteReview);

export default router;
