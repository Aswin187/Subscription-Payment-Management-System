import sequelize from '../config/database';
import { User } from './User';
import { Customer } from './Customer';
import { Plan } from './Plan';
import { Subscription } from './Subscription';
import { Payment } from './Payment';
import { WebhookEvent } from './WebhookEvent';

// Associations

// Customer <-> User
Customer.hasOne(User, { foreignKey: 'customerId', as: 'user', onDelete: 'SET NULL' });
User.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer', onDelete: 'SET NULL' });

// Customer <-> Subscription
Customer.hasMany(Subscription, { foreignKey: 'customerId', as: 'subscriptions', onDelete: 'CASCADE' });
Subscription.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

// Plan <-> Subscription
Plan.hasMany(Subscription, { foreignKey: 'planId', as: 'subscriptions' });
Subscription.belongsTo(Plan, { foreignKey: 'planId', as: 'selectedPlan' });

// Customer <-> Payment
Customer.hasMany(Payment, { foreignKey: 'customerId', as: 'payments', onDelete: 'CASCADE' });
Payment.belongsTo(Customer, { foreignKey: 'customerId', as: 'customer' });

// Subscription <-> Payment
Subscription.hasMany(Payment, { foreignKey: 'subscriptionId', as: 'payments', onDelete: 'CASCADE' });
Payment.belongsTo(Subscription, { foreignKey: 'subscriptionId', as: 'subscription' });

export {
  sequelize,
  User,
  Customer,
  Plan,
  Subscription,
  Payment,
  WebhookEvent,
};
