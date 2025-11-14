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
    await queryInterface.createTable('AuditLogs', {
      log_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      table_name: {
        type: Sequelize.STRING(50),
        allowNull: false
      },
      record_id: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      action: {
        type: Sequelize.STRING(20),
        allowNull: false
      },
      old_values: {
        type: Sequelize.TEXT
      },
      new_values: {
        type: Sequelize.TEXT
      },
      changed_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'user_id'
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE'
      },
      changed_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
        allowNull: false
      },
      ip_address: {
        type: Sequelize.STRING(45)
      },
      user_agent: {
        type: Sequelize.STRING(255)
      }
    });

    await queryInterface.addIndex('AuditLogs', ['table_name', 'record_id'], {
      name: 'idx_audit_table_record',
    });

    await queryInterface.addIndex('AuditLogs', ['changed_by', 'changed_at'], {
      name: 'idx_audit_user_time',
    });

    await queryInterface.addIndex('AuditLogs', ['changed_at'], {
      name: 'idx_audit_time',
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('AuditLogs');
  }
};
