import { Model, DataTypes, Op } from 'sequelize';
import sequelize from '../config/database';

export class Payment extends Model {
  declare id: number;
  declare customerId: number;
  declare subscriptionId: number;
  declare orderId: string;
  declare paymentId: string | null;
  declare amount: number; // cached amount in INR
  declare status: 'CREATED' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Payment.init(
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
    subscriptionId: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    orderId: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    paymentId: {
      type: DataTypes.STRING,
      allowNull: true,
      unique: true,
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
    status: {
      type: DataTypes.ENUM('CREATED', 'SUCCESS', 'FAILED', 'REFUNDED'),
      allowNull: false,
      defaultValue: 'CREATED',
    },
  },
  {
    sequelize,
    tableName: 'payments',
    indexes: [
      { fields: ['customerId'] },
      { fields: ['subscriptionId'] },
      { unique: true, fields: ['orderId'] },
      { unique: true, fields: ['paymentId'], where: { paymentId: { [Op.ne]: null } } },
      { fields: ['status'] },
      { fields: ['createdAt'] },
    ],
  }
);
