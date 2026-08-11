import { z } from 'zod';

export const createSubscriptionSchema = z.object({
  body: z.object({
    customerId: z.number({ required_error: 'customerId is required' }),
    planId: z.number({ required_error: 'planId is required' }),
  }),
});
