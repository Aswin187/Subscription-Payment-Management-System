import { z } from 'zod';

export const createOrderSchema = z.object({
  body: z.object({
    subscriptionId: z.number({ required_error: 'subscriptionId is required' }),
  }),
});

export const verifyPaymentSchema = z.object({
  body: z.object({
    razorpay_order_id: z.string({ required_error: 'razorpay_order_id is required' }),
    razorpay_payment_id: z.string({ required_error: 'razorpay_payment_id is required' }),
    razorpay_signature: z.string({ required_error: 'razorpay_signature is required' }),
  }),
});
