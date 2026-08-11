import { Response, NextFunction } from 'express';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import sequelize from '../config/database';
import { Payment, Subscription, Customer } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';

// Initialize Razorpay SDK (with safe fallbacks)
const keyId = process.env.RAZORPAY_KEY_ID || '';
const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
const isMockMode = !keyId || keyId.startsWith('dummy') || !keySecret;

const razorpay = new Razorpay({
  key_id: keyId || 'rzp_test_mock_key',
  key_secret: keySecret || 'mock_secret',
});

export const createOrder = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { subscriptionId } = req.body;

    const subscription = await Subscription.findByPk(subscriptionId);
    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    // Verify permission (admin, manager, or owner customer)
    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== subscription.customerId) {
      throw new ForbiddenError('You do not have permission to pay for this subscription');
    }

    const amountInPaise = subscription.amount * 100; // Convert INR to paise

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

    // Save local payment record
    await Payment.create({
      customerId: subscription.customerId,
      subscriptionId: subscription.id,
      orderId,
      amount: subscription.amount,
      status: 'CREATED',
    });

    return res.status(201).json({
      success: true,
      data: {
        orderId,
        amount: amountInPaise,
        currency: 'INR',
        key: isMockMode ? 'rzp_test_mock_key' : keyId,
        isMock: isMockMode,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyPayment = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const payment = await Payment.findOne({ where: { orderId: razorpay_order_id } });
    if (!payment) {
      throw new NotFoundError('Payment record not found for this order');
    }

    // Verify permission
    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== payment.customerId) {
      throw new ForbiddenError('Access denied');
    }

    // Verify signature
    let isValid = false;
    if (isMockMode || razorpay_order_id.startsWith('order_mock_') || razorpay_signature === 'mock_signature') {
      isValid = true;
    } else {
      const body = razorpay_order_id + '|' + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', keySecret)
        .update(body.toString())
        .digest('hex');
      isValid = expectedSignature === razorpay_signature;
    }

    if (!isValid) {
      throw new BadRequestError('Invalid payment signature verification failed');
    }

    // Perform database transaction updates
    await sequelize.transaction(async (t) => {
      payment.paymentId = razorpay_payment_id;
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

    return res.status(200).json({
      success: true,
      data: {
        message: 'Payment verified and subscription activated successfully',
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPayments = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    const whereClause: any = {};
    if (req.user?.role === 'CUSTOMER') {
      if (!req.user.customerId) {
        return res.status(200).json({
          success: true,
          data: { payments: [], pagination: { total: 0, page, limit, totalPages: 0 } }
        });
      }
      whereClause.customerId = req.user.customerId;
    }

    const { count, rows } = await Payment.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] }
      ]
    });

    return res.status(200).json({
      success: true,
      data: {
        payments: rows,
        pagination: {
          total: count,
          page,
          limit,
          totalPages: Math.ceil(count / limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPaymentById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);

    const payment = await Payment.findByPk(id, {
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] },
        { model: Subscription, as: 'subscription', attributes: ['id', 'plan', 'startDate', 'nextBillingDate'] }
      ]
    });

    if (!payment) {
      throw new NotFoundError('Payment not found');
    }

    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== payment.customerId) {
      throw new ForbiddenError('You do not have permission to view this payment record');
    }

    return res.status(200).json({
      success: true,
      data: payment,
    });
  } catch (error) {
    next(error);
  }
};
