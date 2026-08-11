import { Sequelize } from 'sequelize';
import dotenv from 'dotenv';
import path from 'path';

dotenv.config();

const dbHost = process.env.DB_HOST;
const dbPort = parseInt(process.env.DB_PORT || '3306');
const dbName = process.env.DB_NAME || 'subscription_db';
const dbUser = process.env.DB_USER || 'root';
const dbPassword = process.env.DB_PASSWORD || '';
const dbDialect = (process.env.DB_DIALECT || 'sqlite') as 'mysql' | 'sqlite';

let sequelize: Sequelize;

// Default to sqlite if DB_HOST is not provided, or if explicitly requested
if (dbDialect === 'sqlite' || !dbHost) {
  const storagePath = process.env.NODE_ENV === 'test'
    ? ':memory:'
    : path.join(__dirname, '../../../database.sqlite');
  
  sequelize = new Sequelize({
    dialect: 'sqlite',
    storage: storagePath,
    logging: false,
  });
} else {
  sequelize = new Sequelize(dbName, dbUser, dbPassword, {
    host: dbHost,
    port: dbPort,
    dialect: 'mysql',
    logging: false,
    dialectOptions: {
      decimalNumbers: true,
    },
  });
}

export default sequelize;
