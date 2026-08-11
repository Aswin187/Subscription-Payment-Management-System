import { Request, Response, NextFunction } from 'express';
import { Subscription, Customer, Plan } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';

export const getSubscriptions = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const offset = (page - 1) * limit;

    const whereClause: any = {};
    if (req.user?.role === 'CUSTOMER') {
      if (!req.user.customerId) {
        return res.status(200).json({
          success: true,
          data: {
            subscriptions: [],
            pagination: { total: 0, page, limit, totalPages: 0 }
          }
        });
      }
      whereClause.customerId = req.user.customerId;
    }

    const { count, rows } = await Subscription.findAndCountAll({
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
        subscriptions: rows,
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

export const createSubscription = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { customerId, planId } = req.body;

    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== customerId) {
      throw new ForbiddenError('You can only create subscriptions for your own account');
    }

    const customer = await Customer.findByPk(customerId);
    if (!customer) {
      throw new NotFoundError('Customer not found');
    }
    if (customer.status !== 'ACTIVE') {
      throw new BadRequestError('Cannot create subscription for an inactive customer');
    }

    const plan = await Plan.findByPk(planId);
    if (!plan) {
      throw new NotFoundError('Plan not found');
    }

    const startDate = new Date();
    const nextBillingDate = new Date();
    nextBillingDate.setDate(startDate.getDate() + 30); // 30-day billing cycle

    const subscription = await Subscription.create({
      customerId,
      planId,
      plan: plan.name,
      amount: plan.amount,
      status: 'PENDING',
      startDate,
      nextBillingDate,
    });

    return res.status(201).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};

export const getSubscriptionById = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const subscription = await Subscription.findByPk(id, {
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] }
      ]
    });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== subscription.customerId) {
      throw new ForbiddenError('You do not have permission to view this subscription');
    }

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};

export const cancelSubscription = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const id = parseInt(req.params.id);
    const subscription = await Subscription.findByPk(id);

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (req.user?.role === 'CUSTOMER' && req.user?.customerId !== subscription.customerId) {
      throw new ForbiddenError('You do not have permission to cancel this subscription');
    }

    subscription.status = 'CANCELLED';
    await subscription.save();

    return res.status(200).json({
      success: true,
      data: subscription,
    });
  } catch (error) {
    next(error);
  }
};

export const getPlans = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const plans = await Plan.findAll();
    return res.status(200).json({
      success: true,
      data: plans,
    });
  } catch (error) {
    next(error);
  }
};

