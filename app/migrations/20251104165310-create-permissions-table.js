'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add altering commands here.
     *
     * Example:
     * await queryInterface.createTable('users', { id: Sequelize.INTEGER });
     */
    await queryInterface.createTable('Permissions', {
      permission_id: { 
        type: Sequelize.INTEGER, 
        autoIncrement: true, 
        primaryKey: true 
      },
      permission_name: { 
        type: Sequelize.STRING(50), 
        allowNull: false 
      },
      permission_group: { 
        type: Sequelize.STRING(50), 
        allowNull: false 
      },
      description: Sequelize.TEXT,
      is_active: { 
        type: Sequelize.BOOLEAN, 
        defaultValue: true 
      },
      created_at: { 
        type: Sequelize.DATE, 
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') 
      },
    });
    await queryInterface.addIndex('Permissions', ['permission_name'], { 
      unique: true, 
      name: 'uq_permissions_name' 
    });
    await queryInterface.addIndex('Permissions', ['permission_group'], { 
      name: 'idx_permissions_group' 
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('Permissions');
  }
};
