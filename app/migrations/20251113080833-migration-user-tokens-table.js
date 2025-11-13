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
    await queryInterface.createTable('UserTokens', {
      user_token_id: {
        type: Sequelize.INTEGER,
        autoIncrement: true,
        primaryKey: true
      },
      user_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'user_id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      access_token: {
        type: Sequelize.STRING(500),
        allowNull: false,
      },
      refresh_token: {
        type: Sequelize.STRING(500),
        allowNull: false,
        unique: true
      },
      access_expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      refresh_expires_at: {
        type: Sequelize.DATE,
        allowNull: false,
      },
      is_revoked: {
        type: Sequelize.BOOLEAN,
        defaultValue: false,
      },
      revoked_at: {
        type: Sequelize.DATE,
      },
      create_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: false
      },
      last_used_at: {
        type: Sequelize.DATE
      }
    });

    await queryInterface.addIndex('UserTokens', ['refresh_token'], {
      unique: true,
      name: 'uq_tokens_refresh'
    });

    await queryInterface.addIndex('UserTokens', ['user_id', 'is_revoked'], {
      name: 'idx_tokens_user_active'
    });
    
    await queryInterface.addIndex('UserTokens', ['access_token'], {
      name: 'idx_tokens_access'
    });
    
    await queryInterface.addIndex('UserTokens', ['refresh_expires_at', 'is_revoked'], {
      name: 'idx_tokens_valid'
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('UserTokens');
  }
};
