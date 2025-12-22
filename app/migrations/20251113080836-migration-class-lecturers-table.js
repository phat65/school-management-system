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
    await queryInterface.createTable('ClassLecturers', {
      class_lecturer_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      class_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Classes',
          key: 'class_id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      lecturer_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Lecturers',
          key: 'user_id'
        },
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE'
      },
      is_primary: {
        type: Sequelize.BOOLEAN
      },
      assigned_by: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'Users',
          key: 'user_id'
        },
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE'
      },
      notes: {
        type: Sequelize.TEXT
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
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

    await queryInterface.addIndex('ClassLecturers', ['class_id', 'lecturer_id'], {
      name: 'uq_class_lecturers',
      unique: true,
    });

    await queryInterface.addIndex('ClassLecturers', ['class_id', 'is_primary'], {
      name: 'idx_cl_class_primary',
    });

    await queryInterface.addIndex('ClassLecturers', ['lecturer_id', 'is_active'], {
      name: 'idx_cl_lecturer_active',
    });

    await queryInterface.addIndex('ClassLecturers', ['class_id', 'is_active'], {
      name: 'idx_cl_class_active',
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('ClassLecturers');
  }
};
