'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('payments', {
      id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true,
        allowNull: false
      },
      customerId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'customers',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      subscriptionId: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'subscriptions',
          key: 'id'
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE'
      },
      orderId: {
        type: Sequelize.STRING,
        allowNull: false,
        unique: true
      },
      paymentId: {
        type: Sequelize.STRING,
        allowNull: true,
        unique: true
      },
      amount: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      status: {
        type: Sequelize.ENUM('CREATED', 'SUCCESS', 'FAILED', 'REFUNDED'),
        allowNull: false,
        defaultValue: 'CREATED'
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false
      }
    });

    await queryInterface.addIndex('payments', ['customerId']);
    await queryInterface.addIndex('payments', ['subscriptionId']);
    await queryInterface.addIndex('payments', ['orderId']);
    await queryInterface.addIndex('payments', ['paymentId']);
    await queryInterface.addIndex('payments', ['status']);
    await queryInterface.addIndex('payments', ['createdAt']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('payments');
  }
};
