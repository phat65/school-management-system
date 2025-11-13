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
    await queryInterface.createTable('Lecturers', {
      user_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        allowNull: false,
        references: {
          model: 'Users',
          key: 'user_id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
      },
      lecturer_code: {
        type: Sequelize.STRING(50),
        allowNull: false,
        unique: true
      },
      department_id: {
        type: Sequelize.INTEGER,
        allowNull: false
      },
      academic_rank: {
        type: Sequelize.STRING(50)
      },
      degree: {
        type: Sequelize.STRING(50)
      },
      specialization: {
        type: Sequelize.STRING(255)
      },
      office_room: {
        type: Sequelize.STRING(50)
      },
      office_hours: {
        type: Sequelize.STRING(255)
      },
      bio: {
        type: Sequelize.TEXT
      },
      is_active: {
        type: Sequelize.BOOLEAN,
        defaultValue: true
      },
      created_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
        allowNull: false
      },
      updated_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP')
      }
    });

    await queryInterface.addIndex('Lecturers', ['lecturer_code'], {
      unique: true,
      name: 'uq_lecturers_code'
    });

    await queryInterface.addIndex('Lecturers', ['department_id'], {
      name: 'idx_lecturers_dept'
    });

    await queryInterface.addIndex('Lecturers', ['is_active'], {
      name: 'idx_lecturers_activate'
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('Lecturers');
  }
};
