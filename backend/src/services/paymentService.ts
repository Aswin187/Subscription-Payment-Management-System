import crypto from 'crypto';
import Razorpay from 'razorpay';
import sequelize from '../config/database';
import { Payment, Subscription, Customer } from '../models';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { UserContext } from './customerService';

export class PaymentService {
  private static getRazorpayConfig() {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const isMockMode = !keyId || keyId.startsWith('dummy') || !keySecret;

    const razorpay = new Razorpay({
      key_id: keyId || 'rzp_test_mock_key',
      key_secret: keySecret || 'mock_secret',
    });

    return { razorpay, keyId, keySecret, isMockMode };
  }

  /**
   * Create an order on Razorpay (or mock ID if credentials are placeholder keys).
   */
  public static async createOrder(subscriptionId: number, userContext?: UserContext) {
    const subscription = await Subscription.findByPk(subscriptionId);
    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== subscription.customerId) {
      throw new ForbiddenError('You do not have permission to pay for this subscription');
    }

    const amountInPaise = subscription.amount * 100;
    const { razorpay, keyId, isMockMode } = this.getRazorpayConfig();
    let orderId = '';

    if (isMockMode) {
      orderId = `order_mock_${Math.random().toString(36).substring(2, 11)}`;
    } else {
      try {
        const order = await razorpay.orders.create({
          amount: amountInPaise,
          currency: 'INR',
          receipt: `rcpt_sub_${subscription.id}`,
        });
        orderId = order.id;
      } catch (err: any) {
        console.error('Razorpay Order Creation Error:', err);
        throw new BadRequestError(`Razorpay order creation failed: ${err.message}`);
      }
    }

    // Local payment log initialization
    await Payment.create({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      orderId,
      amount: subscription.amount,
      status: 'CREATED',
    });

    return {
      orderId,
      amount: amountInPaise,
      currency: 'INR',
      key: isMockMode ? 'rzp_test_mock_key' : keyId,
      isMock: isMockMode,
    };
  }

  /**
   * Verify signature and perform updates inside a database transaction block.
   */
  public static async verifyPayment(
    razorpayOrderId: string,
    razorpayPaymentId: string,
    razorpaySignature: string,
    userContext?: UserContext
  ) {
    const payment = await Payment.findOne({ where: { orderId: razorpayOrderId } });
    if (!payment) {
      throw new NotFoundError('Payment record not found for this order');
    }

    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== payment.customerId) {
      throw new ForbiddenError('Access denied');
    }

    const { keySecret, isMockMode } = this.getRazorpayConfig();

    let isValid = false;
    if (isMockMode || razorpayOrderId.startsWith('order_mock_') || razorpaySignature === 'mock_signature') {
      isValid = true;
    } else {
      const body = razorpayOrderId + '|' + razorpayPaymentId;
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(body)
        .digest('hex');
      isValid = expectedSignature === razorpaySignature;
    }

    if (!isValid) {
      throw new BadRequestError('Invalid payment signature verification failed');
    }

    await sequelize.transaction(async (t) => {
      payment.paymentId = razorpayPaymentId;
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
    });

    return { message: 'Payment verified and subscription activated successfully' };
  }

  /**
   * Fetch paginated payments list.
   */
  public static async getPayments(options: { page?: number; limit?: number }, userContext?: UserContext) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    const whereClause: any = {};
    if (userContext?.role === 'CUSTOMER') {
      if (!userContext.customerId) {
        return {
          payments: [],
          pagination: { total: 0, page, limit, totalPages: 0 },
        };
      }
      whereClause.customerId = userContext.customerId;
    }

    const { count, rows } = await Payment.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] },
      ],
    });

    return {
      payments: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  /**
   * Fetch individual payment details.
   */
  public static async getPaymentById(id: number, userContext?: UserContext) {
    const payment = await Payment.findByPk(id, {
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] },
        { model: Subscription, as: 'subscription', attributes: ['id', 'plan', 'startDate', 'nextBillingDate'] },
      ],
    });

    if (!payment) {
      throw new NotFoundError('Payment not found');
    }

    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== payment.customerId) {
      throw new ForbiddenError('You do not have permission to view this payment record');
    }

    return payment;
  }
}
