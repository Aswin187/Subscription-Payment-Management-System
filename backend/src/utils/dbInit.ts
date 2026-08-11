import bcrypt from 'bcryptjs';
import sequelize from '../config/database';
import { Plan, User, Customer } from '../models';

export const initializeDatabase = async () => {
  try {
    // Synchronize schema tables
    await sequelize.sync();
    console.log('Database schema synchronized.');

    // Seed Plans if empty
    const planCount = await Plan.count();
    if (planCount === 0) {
      await Plan.bulkCreate([
        { id: 1, name: 'Basic', amount: 499 },
        { id: 2, name: 'Pro', amount: 999 },
        { id: 3, name: 'Enterprise', amount: 1999 },
      ]);
      console.log('Default plans (Basic, Pro, Enterprise) seeded successfully.');
    }

    // Seed Users & Customer profiles if empty
    const userCount = await User.count();
    if (userCount === 0) {
      const hashedPassword = await bcrypt.hash('Password123!', 10);

      // Create Admin User
      await User.create({
        name: 'Admin',
        email: 'admin@example.com',
        password: hashedPassword,
        role: 'ADMIN',
        status: 'ACTIVE',
      });

      // Create Manager User
      await User.create({
        name: 'Manager',
        email: 'manager@example.com',
        password: hashedPassword,
        role: 'MANAGER',
        status: 'ACTIVE',
      });

      // Create Customer profile
      const customerProfile = await Customer.create({
        name: 'Customer',
        email: 'customer@example.com',
        phone: '9876543210',
        status: 'ACTIVE',
      });

      // Create Customer User linked to the profile
      await User.create({
        name: 'Customer',
        email: 'customer@example.com',
        password: hashedPassword,
        role: 'CUSTOMER',
        customerId: customerProfile.id,
        status: 'ACTIVE',
      });

      console.log('Default development users (Admin, Manager, Customer) seeded successfully.');
    }
  } catch (error) {
    console.error('Error during database initialization:', error);
  }
};
