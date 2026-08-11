'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const passwordHash = await bcrypt.hash('Password123!', 10);

    // Seed customer profile first so the customer user can map to it
    await queryInterface.bulkInsert('customers', [
      { id: 1, name: 'Customer', email: 'customer@example.com', phone: '9876543210', status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() }
    ], {});

    await queryInterface.bulkInsert('users', [
      { id: 1, name: 'Admin', email: 'admin@example.com', password: passwordHash, role: 'ADMIN', customerId: null, status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() },
      { id: 2, name: 'Manager', email: 'manager@example.com', password: passwordHash, role: 'MANAGER', customerId: null, status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() },
      { id: 3, name: 'Customer', email: 'customer@example.com', password: passwordHash, role: 'CUSTOMER', customerId: 1, status: 'ACTIVE', createdAt: new Date(), updatedAt: new Date() }
    ], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('users', null, {});
    await queryInterface.bulkDelete('customers', null, {});
  }
};
