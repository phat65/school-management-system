'use strict';
module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.addColumn('Schedules', 'deleted_dates', {
      type: Sequelize.JSON, // Hoặc Sequelize.TEXT nếu MySQL bản cũ
      allowNull: true,
      defaultValue: []
    });
  },
  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeColumn('Schedules', 'deleted_dates');
  }
};