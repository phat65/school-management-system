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
    await queryInterface.createTable('UserRoles', {
      user_role_id: { 
        type: Sequelize.INTEGER, 
        autoIncrement: true, 
        primaryKey: true 
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Users', key: 'user_id' },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE',
      },
      role_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: { model: 'Roles', key: 'role_id' },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      },
      assigned_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: { model: 'Users', key: 'user_id' },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      },
      assigned_date: { 
        type: Sequelize.DATE, 
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') 
      },
      expires_at: Sequelize.DATE,
      is_active: { 
        type: Sequelize.BOOLEAN, 
        defaultValue: true 
      },
      created_at: { 
        type: Sequelize.DATE, 
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP') 
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('UserRoles', ['user_id', 'role_id', 'is_active'], { 
      unique: true,
      name: 'uq_user_roles_active' 
    });
    await queryInterface.addIndex('UserRoles', ['user_id', 'is_active'], { 
      name: 'idx_ur_user_active' 
    });
    await queryInterface.addIndex('UserRoles', ['role_id'], { 
      name: 'idx_ur_role' 
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('UserRoles');
  }
};
