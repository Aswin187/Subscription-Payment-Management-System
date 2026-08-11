'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('plans', [
      { id: 1, name: 'Basic', amount: 499, createdAt: new Date(), updatedAt: new Date() },
      { id: 2, name: 'Pro', amount: 999, createdAt: new Date(), updatedAt: new Date() },
      { id: 3, name: 'Enterprise', amount: 1999, createdAt: new Date(), updatedAt: new Date() }
    ], {});
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('plans', null, {});
  }
};
