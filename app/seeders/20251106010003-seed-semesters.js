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
        // semester_id: 1
        // now semester
        semester_code: '2025_FALL',
        semester_name: 'Fall 2025',
        academic_year: '2025-2026',
        semester_type: 'fall',
        start_date: new Date('2025-08-18'),
        end_date: new Date('2025-12-15'),
        enrollment_start_date: new Date('2025-08-01'),
        enrollment_end_date: new Date('2025-08-15'),
        add_drop_deadline: new Date('2025-08-25'),
        midterm_start_date: new Date('2025-10-06'),
        midterm_end_date: new Date('2025-10-10'),
        final_exam_start_date: new Date('2025-12-08'),
        final_exam_end_date: new Date('2025-12-12'),
        is_active: true, // Đặt là 'true' vì đây là học kỳ hiện tại
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // semester_id: 2
        // future semester
        semester_code: '2026_SPRING',
        semester_name: 'Spring 2026',
        academic_year: '2025-2026',
        semester_type: 'spring',
        start_date: new Date('2026-01-19'),
        end_date: new Date('2026-05-18'),
        enrollment_start_date: new Date('2026-01-05'),
        enrollment_end_date: new Date('2026-01-16'),
        add_drop_deadline: new Date('2026-01-30'),
        midterm_start_date: new Date('2026-03-09'),
        midterm_end_date: new Date('2026-03-13'),
        final_exam_start_date: new Date('2026-05-11'),
        final_exam_end_date: new Date('2026-05-15'),
        is_active: false,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // semester_id: 3
        // Passed semester
        semester_code: '2025_SPRING',
        semester_name: 'Spring 2025',
        academic_year: '2024-2025',
        semester_type: 'spring',
        start_date: new Date('2025-01-20'),
        end_date: new Date('2025-05-19'),
        enrollment_start_date: new Date('2025-01-06'),
        enrollment_end_date: new Date('2025-01-17'),
        add_drop_deadline: new Date('2025-01-31'),
        midterm_start_date: new Date('2025-03-10'),
        midterm_end_date: new Date('2025-03-14'),
        final_exam_start_date: new Date('2025-05-12'),
        final_exam_end_date: new Date('2025-05-16'),
        is_active: false,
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
    await queryInterface.bulkDelete('Semesters', null, {});
  }
};
