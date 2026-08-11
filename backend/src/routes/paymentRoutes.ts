import { Router } from 'express';
import {
  createOrder,
  verifyPayment,
  getPayments,
  getPaymentById
} from '../controllers/paymentController';
import { authenticateToken, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createOrderSchema, verifyPaymentSchema } from '../validators/payment';

const router = Router();

router.use(authenticateToken);

router.post('/create-order', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), validate(createOrderSchema), createOrder);
router.post('/verify', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), validate(verifyPaymentSchema), verifyPayment);
router.get('/', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), getPayments);
router.get('/:id', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), getPaymentById);

export default router;
