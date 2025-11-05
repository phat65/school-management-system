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
   await queryInterface.bulkInsert('Permissions', [
    {
      //permission: 1
      permission_name: 'create_user',
      permission_group: 'users',
      description: 'Can create new user to system',
      created_at: new Date()
    },{
      //permission: 2
      permission_name: 'view_user',
      permission_group: 'users',
      description: 'Can view user to system',
      created_at: new Date()
    },{
      //permission 3
      permission_name: 'update_user',
      permission_group: 'users',
      description: 'Can update user to system',
      created_at: new Date()
    },{
      //permission 4
      permission_name: 'delete_user',
      permission_group: 'users',
      description: 'Can delete user to system',
      created_at: new Date()
    },
   ])
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Permissions', null, {});
  }
};
