import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class Subscription extends Model {
  declare id: number;
  declare customerId: number;
  declare planId: number;
  declare plan: string; // Plan name cached
  declare amount: number; // Plan amount cached in INR
  declare status: 'ACTIVE' | 'PENDING' | 'CANCELLED' | 'EXPIRED';
  declare startDate: Date | null;
  declare nextBillingDate: Date | null;
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Subscription.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    customerId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    planId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    plan: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('ACTIVE', 'PENDING', 'CANCELLED', 'EXPIRED'),
      allowNull: false,
      defaultValue: 'PENDING',
    },
    startDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
    nextBillingDate: {
      type: DataTypes.DATE,
      allowNull: true,
    },
  },
  {
    sequelize,
    tableName: 'subscriptions',
    indexes: [
      { fields: ['customerId'] },
      { fields: ['planId'] },
      { fields: ['status'] },
      { fields: ['nextBillingDate'] },
    ],
  }
);
