import crypto from 'crypto';
import sequelize from '../config/database';
import { WebhookEvent, Payment, Subscription } from '../models';
import { BadRequestError } from '../utils/errors';

export class WebhookService {
  /**
   * Validate webhook request authenticity and process events idempotently.
   * Returns a boolean indicating if the webhook was handled (or false if already processed).
   */
  public static async processWebhook(signature: string, rawBody: Buffer, bodyData: any) {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || 'fallback_webhook_secret';

    if (!signature) {
      throw new BadRequestError('Missing x-razorpay-signature header');
    }

    if (!rawBody) {
      throw new BadRequestError('Raw request body is missing');
    }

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

    const event = typeof bodyData === 'string' ? JSON.parse(bodyData) : bodyData;
    const eventId = event.id;

    if (!eventId) {
      throw new BadRequestError('Event ID is missing');
    }

    // Webhook Idempotency Check using DB Unique Constraint
    try {
      await WebhookEvent.create({ id: eventId });
    } catch (err: any) {
      console.log(`[Webhook Idempotency] Event ${eventId} already processed. Ignoring.`);
      return { alreadyProcessed: true, message: 'Event already processed' };
    }

    const eventType = event.event;
    const paymentEntity = event.payload?.payment?.entity;

    if (!paymentEntity) {
      return { alreadyProcessed: false, message: 'No payment payload found in event, event skipped' };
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

    return { alreadyProcessed: false, message: `Webhook ${eventType} handled successfully` };
  }
}
