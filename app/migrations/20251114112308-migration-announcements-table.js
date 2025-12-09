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
    await queryInterface.createTable('Announcements', {
      announcement_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      class_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Classes',
          key: 'class_id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      department_id: {
        type: Sequelize.INTEGER,
        references: {
          model: 'Departments',
          key: 'department_id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      title: {
        type: Sequelize.STRING(255),
        allowNull: false
      },
      content: {
        type: Sequelize.TEXT,
        allowNull: false
      },
      announcement_type: {
        type: Sequelize.STRING(20),
        defaultValue: 'general'
      },
      created_by: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'user_id'
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      target_role: {
        type: Sequelize.STRING(20)
      },
      priority: {
        type: Sequelize.STRING(20),
        defaultValue: 'normal'
      },
      published_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW
      },
      expires_at: {
        type: Sequelize.DATE,
      },
      is_published: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      is_pinned: {
        type: Sequelize.BOOLEAN,
        defaultValue: false
      },
      attachment_url: {
        type: Sequelize.STRING(255)
      },
      created_at: {
        allowNull: false,
        type: Sequelize.DATE
      },
      updated_at: {
        allowNull: false,
        type: Sequelize.DATE
      }
    });

    await queryInterface.addIndex('Announcements', ['class_id', 'published_at'], {
      name: 'idx_announcements_class',
    });

    await queryInterface.addIndex('Announcements', ['published_at', 'expires_at', 'is_published'], {
      name: 'idx_announcements_active',
    });

    await queryInterface.addIndex('Announcements', ['created_by'], {
      name: 'idx_announcements_creator',
    });

    await queryInterface.addIndex('Announcements', ['announcement_type', 'priority'], {
      name: 'idx_announcements_type_priority',
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('Announcements');
  }
};
