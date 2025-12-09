'use strict';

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
    const rolePermissions = [];
    
    // Admin - Full access
    const adminPermissions = [1, 2, 3, 10, 14, 22, 28, 32, 36, 37];
    adminPermissions.forEach(permId => {
      rolePermissions.push({ role_id: 1, permission_id: permId });
    });

    // Assistant - Department scope
    const assistantPermissions = [1, 4, 7, 8, 9, 11, 13, 15, 18, 19, 20, 21, 23, 26, 27, 29, 31, 32, 36, 38, 39, 40, 41];
    assistantPermissions.forEach(permId => {
      rolePermissions.push({ role_id: 2, permission_id: permId });
    });

    // Lecturer - Class scope
    const lecturerPermissions = [5, 16, 24, 26, 27, 30, 33, 35, 36, 39, 41];
    lecturerPermissions.forEach(permId => {
      rolePermissions.push({ role_id: 3, permission_id: permId });
    });

    // Student - Personal scope
    const studentPermissions = [6, 17, 25, 30, 34, 36, 41];
    studentPermissions.forEach(permId => {
      rolePermissions.push({ role_id: 4, permission_id: permId });
    });

    await queryInterface.bulkInsert('RolePermissions', rolePermissions.map(rp => ({
      ...rp,
      created_at: new Date()
    })), {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('RolePermissions', null, {});
  }
};
