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
   await queryInterface.bulkInsert('Enrollment', [
      {
        // enrollment_id: 1
        // Student 3 enrolling in the CURRENT CSE101 class
        student_id: 3,
        class_id: 1,
        enrollment_status: 'enrolled',
        enrollment_type: 'regular',
        enrollment_date: new Date('2025-08-10'), // Enrolled before semester start
        midterm_grade: 6.5,
        final_grade: 7.4,
        total_grade: 7,
        letter_grade: 'B',
        gpa_value: 3,
        is_passed: true,
        total_sessions: 10,
        attended_sessions: 7,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // enrollment_id: 2
        // Student 3 enrolling in the CURRENT CSE201 class
        student_id: 3,
        class_id: 2,
        enrollment_status: 'enrolled',
        enrollment_type: 'regular',
        enrollment_date: new Date('2025-08-11'),
        midterm_grade: 8.50,
        final_grade: 9.00,
        total_grade: 8.80,
        letter_grade: 'A',
        gpa_value: 3.70,
        is_passed: true,
        total_sessions: 10,
        attended_sessions: 8,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // enrollment_id: 2
        // Student 4 enrolling in the CURRENT CSE201 class
        student_id: 4,
        class_id: 2,
        enrollment_status: 'enrolled',
        enrollment_type: 'regular',
        enrollment_date: new Date('2025-08-11'),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // enrollment_id: 3
        // Historical record for Student 3 in the PAST CSE101 class
        student_id: 3,
        class_id: 4, // The 'completed' class from Spring 2025
        enrollment_status: 'completed',
        enrollment_type: 'regular',
        enrollment_date: new Date('2025-01-15'),
        completion_date: new Date('2025-05-19'),
        // Demo grades
        midterm_grade: 8.50,
        final_grade: 9.00,
        total_grade: 8.80,
        letter_grade: 'A',
        gpa_value: 3.70,
        is_passed: true,
        total_sessions: 10,
        attended_sessions: 6,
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
    await queryInterface.bulkDelete('Enrollment', null, {});
  }
};
