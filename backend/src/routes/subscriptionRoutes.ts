import { Router } from 'express';
import {
  getSubscriptions,
  createSubscription,
  getSubscriptionById,
  cancelSubscription,
  getPlans
} from '../controllers/subscriptionController';
import { authenticateToken, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createSubscriptionSchema } from '../validators/subscription';

const router = Router();

router.use(authenticateToken);

router.get('/', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), getSubscriptions);
router.get('/plans', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), getPlans);
router.post('/', requireRole(['ADMIN', 'MANAGER']), validate(createSubscriptionSchema), createSubscription);
router.get('/:id', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), getSubscriptionById);
router.put('/:id/cancel', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), cancelSubscription);

export default router;
