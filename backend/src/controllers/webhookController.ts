import { Request, Response, NextFunction } from 'express';
import { WebhookService } from '../services/webhookService';

export const handleRazorpayWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const rawBody = (req as any).rawBody;

    const result = await WebhookService.processWebhook(signature, rawBody, req.body);

    return res.status(200).json({
      success: true,
      message: result.message,
    });
  } catch (error) {
    next(error);
  }
};
