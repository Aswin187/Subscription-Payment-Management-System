import { Model, DataTypes } from 'sequelize';
import sequelize from '../config/database';

export class Plan extends Model {
  declare id: number;
  declare name: string;
  declare amount: number; // Amount in INR, e.g., 499, 999, 1999
  declare readonly createdAt: Date;
  declare readonly updatedAt: Date;
}

Plan.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING,
      allowNull: false,
      unique: true,
    },
    amount: {
      type: DataTypes.INTEGER,
      allowNull: false,
      validate: {
        min: 0,
      },
    },
  },
  {
    sequelize,
    tableName: 'plans',
  }
);
