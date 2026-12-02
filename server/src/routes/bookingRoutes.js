import { Router } from 'express';
import {
  cancelBooking,
  cancelPaymentSession,
  completeBooking,
  confirmBookingPayment,
  confirmPaymentDemo,
  createBookings,
  getAvailability,
  getMyBookings,
  getOwnerBookings,
  getPaymentSession,
  markPaymentTransferred,
  updateBooking,
} from '../controllers/bookingController.js';
import { requireAuth, requireRole } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/availability', getAvailability);
router.post('/', requireAuth, createBookings);
router.get('/my', requireAuth, getMyBookings);
router.get('/owner', requireRole('owner'), getOwnerBookings);

router.get('/payment/:paymentCode', requireAuth, getPaymentSession);
router.patch('/payment/:paymentCode/mark-paid', requireAuth, markPaymentTransferred);
router.patch('/payment/:paymentCode/confirm-demo', requireAuth, confirmPaymentDemo);
router.patch('/payment/:paymentCode/cancel', requireAuth, cancelPaymentSession);

router.put('/:id', requireAuth, updateBooking);
router.patch('/:id/confirm-payment', requireRole('owner'), confirmBookingPayment);
router.patch('/:id/cancel', requireAuth, cancelBooking);
router.patch('/:id/complete', requireRole('owner'), completeBooking);

export default router;
