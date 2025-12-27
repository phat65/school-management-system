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
   await queryInterface.bulkInsert('Semesters', [
      {
        semester_id: 1,
        semester_code: '2025_WINTER',
        semester_name: 'Winter 2025',
        academic_year: '2025-2026',
        enrollment_date: new Date('2025-10-15'),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        semester_id: 2,
        semester_code: '2026_SPRING',
        semester_name: 'Spring 2026',
        academic_year: '2025-2026',
        enrollment_date: new Date('2026-01-01'),
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        semester_id: 3,
        semester_code: '2026_SUMMER',
        semester_name: 'Summer 2026',
        academic_year: '2025-2026',
        enrollment_date: new Date('2026-03-10'),
        is_active: false,
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Semesters', null, {});
  }
};
