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
    await queryInterface.bulkInsert('Students', [
      {
        user_id: 3,
        student_code: 'student',
        major_id: '1',
        admission_year: '2022',
        expected_graduation_year: '2026',
        student_status: 'active',
        gpa: 15.35,
        total_credits: 180,
        academic_advisor_id: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        user_id: 4,
        student_code: 'student1',
        major_id: '2',
        admission_year: '2022',
        expected_graduation_year: '2026',
        student_status: 'active',
        gpa: 18.3,
        total_credits: 180,
        academic_advisor_id: 2,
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
    await queryInterface.bulkDelete('Students', null, {});
  }
};
