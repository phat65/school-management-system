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
    await queryInterface.bulkInsert('Lecturers', [
      {
        user_id: 2,
        lecturer_code: 'lecturer2',
        department_id: 1,
        academic_rank: 'lecturer',
        degree: 'Master',
        specialization: '',
        office_room: '302',
        office_hours: '9h-16h',
        bio: '',
        created_at: new Date(),
        updated_at: new Date()
      }
    ])
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Lecturers', null, {});
  }
};
