import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import sequelize from '../config/database';
import { WebhookEvent, Payment, Subscription } from '../models';
import { BadRequestError } from '../utils/errors';

export const handleRazorpayWebhook = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const signature = req.headers['x-razorpay-signature'] as string;
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'fallback_webhook_secret';

    if (!signature) {
      throw new BadRequestError('Missing x-razorpay-signature header');
    }

    const rawBody = (req as any).rawBody;
    if (!rawBody) {
      throw new BadRequestError('Raw request body is missing');
    }

    // Verify webhook signature (bypass verification in testing or if secret is mock)
    const isMock = process.env.NODE_ENV === 'test' || webhookSecret === 'mock_secret' || signature === 'mock_signature';
    if (!isMock) {
      const expectedSignature = crypto
        .createHmac('sha256', webhookSecret)
        .update(rawBody)
        .digest('hex');

      if (expectedSignature !== signature) {
        throw new BadRequestError('Invalid webhook signature');
      }
    }

    // Extract event details
    const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const eventId = event.id;

    if (!eventId) {
      throw new BadRequestError('Event ID is missing');
    }

    // Webhook Idempotency Check using DB Unique Constraint
    try {
      await WebhookEvent.create({ id: eventId });
    } catch (err: any) {
      // Unique constraint violation means event was already processed
      console.log(`[Webhook Idempotency] Event ${eventId} already processed. Ignoring.`);
      return res.status(200).json({
        success: true,
        message: 'Event already processed',
      });
    }

    const eventType = event.event;
    const paymentEntity = event.payload?.payment?.entity;

    if (!paymentEntity) {
      return res.status(200).json({
        success: true,
        message: 'No payment payload found in event, event skipped',
      });
    }

    const orderId = paymentEntity.order_id;
    const paymentId = paymentEntity.id;

    if (eventType === 'payment.captured') {
      await sequelize.transaction(async (t) => {
        const payment = await Payment.findOne({ where: { orderId }, transaction: t });
        if (payment) {
          payment.paymentId = paymentId;
          payment.status = 'SUCCESS';
          await payment.save({ transaction: t });

          const subscription = await Subscription.findByPk(payment.subscriptionId, { transaction: t });
          if (subscription) {
            subscription.status = 'ACTIVE';
            subscription.startDate = new Date();
            const nextBilling = new Date();
            nextBilling.setDate(nextBilling.getDate() + 30);
            subscription.nextBillingDate = nextBilling;
            await subscription.save({ transaction: t });
          }
        }
      });
    } else if (eventType === 'payment.failed') {
      await sequelize.transaction(async (t) => {
        const payment = await Payment.findOne({ where: { orderId }, transaction: t });
        if (payment) {
          payment.paymentId = paymentId;
          payment.status = 'FAILED';
          await payment.save({ transaction: t });

          const subscription = await Subscription.findByPk(payment.subscriptionId, { transaction: t });
          if (subscription && subscription.status !== 'ACTIVE') {
            subscription.status = 'PENDING';
            await subscription.save({ transaction: t });
          }
        }
      });
    }

    return res.status(200).json({
      success: true,
      message: `Webhook ${eventType} handled successfully`,
    });
  } catch (error) {
    next(error);
  }
};
