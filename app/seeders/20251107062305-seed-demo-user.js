'use strict';
const bcrypt = require('bcryptjs');
/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    /**
     * Add seed commands here.
     *
     * Example:
     * await queryInterface.bulkInsert('People', [{
     *   name: 'John Doe',
     *   isBetaMember: false
     * }], {});
    */
    const password = await bcrypt.hash('password123', 10);
    const users = [];
    let userId = 1;

    // --- 1. Admin ---
    users.push({
      user_id: userId++,
      username: 'admin',
      email: 'admin@university.edu.vn',
      password_hash: password,
      first_name: 'Admin',
      last_name: 'System',
      full_name: 'System Admin',
      gender: 'male',
      is_active: true,
      is_deleted: false,
      created_at: new Date(),
      updated_at: new Date()
    });

    await queryInterface.bulkInsert('Users', users, {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Users', null, {});
  }
};
