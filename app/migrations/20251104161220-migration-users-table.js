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
     await queryInterface.createTable('Users', {
        user_id: {
          type: Sequelize.INTEGER,
          primaryKey: true,
          autoIncrement: true,
        },
        username: {
          type: Sequelize.STRING(100),
          allowNull: false,
          unique: true,
        },
        email: {
          type: Sequelize.STRING(50),
          unique: true,
        },
        password_hash: {
          type: Sequelize.STRING(100),
          allowNull: false,
        },
        first_name: {
          type: Sequelize.STRING(50),
          allowNull: false,
        },
        last_name: {
          type: Sequelize.STRING(50),
          allowNull: false,
        },
        full_name: {
          type: Sequelize.STRING(100),
        },
        date_of_birth: {
          type: Sequelize.DATEONLY,
        },
        gender: {
          type: Sequelize.STRING(20),
        },
        phone: {
          type: Sequelize.STRING(20),
        },
        address: {
          type: Sequelize.STRING(255),
        },
        avatar_url: {
          type: Sequelize.STRING(255),
        },
        is_active: {
          type: Sequelize.BOOLEAN,
          defaultValue: true,
        },
        is_deleted: {
          type: Sequelize.BOOLEAN,
          defaultValue: false,
        },
        last_login_at: Sequelize.DATE,
        password_changed_at: Sequelize.DATE,
        email_verified_at: Sequelize.DATE,
        created_at: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        },
        updated_at: {
          type: Sequelize.DATE,
          defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
        },
        deleted_at: Sequelize.DATE,
      });

      // Indexes
      await queryInterface.addIndex('Users', ['username'], {
        unique: true,
        name: 'uq_users_username',
      });

      await queryInterface.addIndex('Users', ['email'], {
        unique: true,
        name: 'uq_users_email',
      });

      await queryInterface.addIndex('Users', ['is_active', 'is_deleted'], {
        name: 'idx_users_status',
      });

      await queryInterface.addIndex('Users', ['last_name', 'first_name'], {
        name: 'idx_users_name',
      });
    },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('Users');
  }
};
