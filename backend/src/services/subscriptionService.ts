import { Subscription, Customer, Plan } from '../models';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { UserContext } from './customerService';

export interface SubscriptionQueryOptions {
  page?: number;
  limit?: number;
}

export class SubscriptionService {
  /**
   * List paginated subscriptions. If the user is a CUSTOMER, filter by their customerId.
   */
  public static async getSubscriptions(options: SubscriptionQueryOptions, userContext?: UserContext) {
    const page = options.page || 1;
    const limit = options.limit || 10;
    const offset = (page - 1) * limit;

    const whereClause: any = {};
    if (userContext?.role === 'CUSTOMER') {
      if (!userContext.customerId) {
        return {
          subscriptions: [],
          pagination: { total: 0, page, limit, totalPages: 0 },
        };
      }
      whereClause.customerId = userContext.customerId;
    }

    const { count, rows } = await Subscription.findAndCountAll({
      where: whereClause,
      limit,
      offset,
      order: [['createdAt', 'DESC']],
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] },
      ],
    });

    return {
      subscriptions: rows,
      pagination: {
        total: count,
        page,
        limit,
        totalPages: Math.ceil(count / limit),
      },
    };
  }

  /**
   * Register a new pending subscription contract.
   */
  public static async createSubscription(customerId: number, planId: number, userContext?: UserContext) {
    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== customerId) {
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

    return await Subscription.create({
      customerId,
      planId,
      plan: plan.name,
      amount: plan.amount,
      status: 'PENDING',
      startDate,
      nextBillingDate,
    });
  }

  /**
   * Retrieve subscription profile details.
   */
  public static async getSubscriptionById(id: number, userContext?: UserContext) {
    const subscription = await Subscription.findByPk(id, {
      include: [
        { model: Customer, as: 'customer', attributes: ['id', 'name', 'email'] },
      ],
    });

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== subscription.customerId) {
      throw new ForbiddenError('You do not have permission to view this subscription');
    }

    return subscription;
  }

  /**
   * Cancel subscription.
   */
  public static async cancelSubscription(id: number, userContext?: UserContext) {
    const subscription = await Subscription.findByPk(id);

    if (!subscription) {
      throw new NotFoundError('Subscription not found');
    }

    if (userContext?.role === 'CUSTOMER' && userContext?.customerId !== subscription.customerId) {
      throw new ForbiddenError('You do not have permission to cancel this subscription');
    }

    subscription.status = 'CANCELLED';
    await subscription.save();
    return subscription;
  }

  /**
   * Get all active pricing tiers.
   */
  public static async getPlans() {
    return await Plan.findAll();
  }
}
