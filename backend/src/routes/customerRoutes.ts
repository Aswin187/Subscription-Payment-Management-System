import { Router } from 'express';
import {
  getCustomers,
  createCustomer,
  getCustomerById,
  updateCustomer,
  deleteCustomer
} from '../controllers/customerController';
import { authenticateToken, requireRole } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { createCustomerSchema, updateCustomerSchema } from '../validators/customer';

const router = Router();

// Protect all customer routes with JWT authentication
router.use(authenticateToken);

router.get('/', requireRole(['ADMIN', 'MANAGER']), getCustomers);
router.post('/', requireRole(['ADMIN', 'MANAGER']), validate(createCustomerSchema), createCustomer);
router.get('/:id', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), getCustomerById);
router.put('/:id', requireRole(['ADMIN', 'MANAGER', 'CUSTOMER']), validate(updateCustomerSchema), updateCustomer);
router.delete('/:id', requireRole(['ADMIN']), deleteCustomer);

export default router;
