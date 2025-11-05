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
    await queryInterface.bulkInsert('RolePermissions', [
      {
        role_id: 1,
        permission_id: 1,
        created_at: new Date(),
      },{
        role_id: 1,
        permission_id: 2,
        created_at: new Date(),
      },{
        role_id: 1,
        permission_id: 3,
        created_at: new Date(),
      },{
        role_id: 1,
        permission_id: 4,
        created_at: new Date(),
      }
    ]);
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
