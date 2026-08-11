import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class WebhookEvent extends Model {
  declare id: string; // Razorpay Event ID (e.g., evt_xxxx)
  declare processedAt: Date;
}

WebhookEvent.init(
  {
    id: {
      type: DataTypes.STRING,
      primaryKey: true,
      allowNull: false,
    },
    processedAt: {
      type: DataTypes.DATE,
      allowNull: false,
      defaultValue: DataTypes.NOW,
    },
  },
  {
    sequelize,
    tableName: 'webhook_events',
    timestamps: false,
  }
);
