import { Response, NextFunction } from 'express';
import { Customer, Subscription, Payment } from '../models';
import { AuthenticatedRequest } from '../middleware/auth';

export const getDashboardStats = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const totalCustomers = await Customer.count();
    const activeSubscriptions = await Subscription.count({ where: { status: 'ACTIVE' } });

    const totalRevenueResult = await Payment.sum('amount', { where: { status: 'SUCCESS' } });
    const totalRevenue = totalRevenueResult || 0;

    const successfulPayments = await Payment.count({ where: { status: 'SUCCESS' } });
    const failedPayments = await Payment.count({ where: { status: 'FAILED' } });

    // Fetch last 100 successful payments to group in memory, avoiding dialect-specific date formatting
    const recentPayments = await Payment.findAll({
      where: { status: 'SUCCESS' },
      limit: 100,
      order: [['createdAt', 'DESC']],
      attributes: ['amount', 'createdAt'],
    });

    const revenueByDate: { [date: string]: number } = {};
    recentPayments.forEach((p) => {
      const dateStr = p.createdAt.toISOString().split('T')[0];
      revenueByDate[dateStr] = (revenueByDate[dateStr] || 0) + p.amount;
    });

    const chartData = Object.keys(revenueByDate)
      .map((date) => ({ date, amount: revenueByDate[date] }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-7); // Last 7 days with revenue

    const planDistribution = {
      Basic: await Subscription.count({ where: { plan: 'Basic', status: 'ACTIVE' } }),
      Pro: await Subscription.count({ where: { plan: 'Pro', status: 'ACTIVE' } }),
      Enterprise: await Subscription.count({ where: { plan: 'Enterprise', status: 'ACTIVE' } }),
    };

    return res.status(200).json({
      success: true,
      data: {
        totalCustomers,
        activeSubscriptions,
        totalRevenue,
        successfulPayments,
        failedPayments,
        chartData,
        planDistribution,
      },
    });
  } catch (error) {
    next(error);
  }
};
