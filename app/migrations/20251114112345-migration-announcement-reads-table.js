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
    await queryInterface.createTable('AnnouncementReads', {
      read_id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false
      },
      announcement_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'Announcements',
          key: 'announcement_id'
        },
        onDelete: 'CASCADE',
        onUpdate: 'CASCADE'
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
      read_at: {
        type: Sequelize.DATE,
        defaultValue: Sequelize.NOW,
        allowNull: false
      }
    });

    await queryInterface.addIndex('AnnouncementReads', ['announcement_id', 'user_id'], {
      name: 'uq_announcement_reads',
      unique: true
    });

    await queryInterface.addIndex('AnnouncementReads', ['user_id', 'read_at'], {
      name: 'idx_reads_user_time',
    });
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add reverting commands here.
     *
     * Example:
     * await queryInterface.dropTable('users');
     */
    await queryInterface.dropTable('AnnouncementReads');
  }
};
