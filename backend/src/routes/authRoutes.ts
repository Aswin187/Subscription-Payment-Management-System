import { Router } from 'express';
import { login } from '../controllers/authController';
import { loginLimiter } from '../middleware/rateLimiter';
import { validate } from '../middleware/validate';
import { loginSchema } from '../validators/auth';

const router = Router();

router.post('/login', loginLimiter, validate(loginSchema), login);

export default router;
