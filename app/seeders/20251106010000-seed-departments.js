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
    await queryInterface.bulkInsert('Departments', [
      {
        // department_id: 1
        department_code: 'CSE',
        department_name: 'Faculty of Computer Science and Engineering',
        description: 'Training in Software Engineering, Information Security, and Computer Networks.',
        head_lecturer_id: null, // Will be updated later
        phone: '028111222',
        email: 'cse@university.edu',
        location: 'Building A1, Room 101',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // department_id: 2
        department_code: 'GEN',
        department_name: 'Faculty of General Sciences',
        description: 'Responsible for teaching foundational subjects like Math, Physics, and Philosophy.',
        head_lecturer_id: null,
        phone: '028777888',
        email: 'general@university.edu',
        location: 'Building C1, Room 101',
        created_at: new Date(),
        updated_at: new Date()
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
    await queryInterface.bulkDelete('Departments', null, {});
  }
};
