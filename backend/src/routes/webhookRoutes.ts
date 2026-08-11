import { Router } from 'express';
import { handleRazorpayWebhook } from '../controllers/webhookController';

const router = Router();

// Note: webhook signature verification is handled inside the controller on the raw body buffer
router.post('/razorpay', handleRazorpayWebhook);

export default router;
