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
   await queryInterface.bulkInsert('Grades', [
      //Grades for PAST Enrollment (ID 3)
      // This student has completed grades
      {
        // grade_id: 1
        enrollment_id: 3, // Student 3 in Past CSE101
        component_id: 7,  // Midterm Exam (Past)
        score: 8.50,
        graded_by: 2,     // Graded by Lecturer
        graded_at: new Date('2025-03-20'),
        feedback: 'Good work, but review chapter 4.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // grade_id: 2
        enrollment_id: 3, // Student 3 in Past CSE101
        component_id: 8,  // Final Exam (Past)
        score: 9.00,
        graded_by: 2,
        graded_at: new Date('2025-05-20'),
        feedback: 'Excellent final exam!',
        created_at: new Date(),
        updated_at: new Date()
      },

      //Grades for CURRENT Enrollment (ID 1 & 2)
      // Simulating grades being entered during the semester
      {
        // grade_id: 3
        enrollment_id: 1, // Student 3 in Current CSE101
        component_id: 1,  // Attendance
        score: 9.50,      // e.g., 95% attendance so far
        graded_by: 2,
        graded_at: new Date('2025-11-14'), // Graded today
        feedback: 'Good attendance record.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // grade_id: 4
        enrollment_id: 1, // Student 3 in Current CSE101
        component_id: 2,  // Midterm Exam (Current)
        score: 7.00,
        graded_by: 2,
        graded_at: new Date('2025-10-15'), // Graded last month
        feedback: 'Solid understanding, but need more detail on answers.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // grade_id: 5
        enrollment_id: 2, // Student 3 in Current CSE201
        component_id: 4,  // Assignment 1
        score: 8.00,
        graded_by: 2,
        graded_at: new Date('2025-10-05'),
        feedback: 'Code is clean, but comments are missing.',
        created_at: new Date(),
        updated_at: new Date()
      }
      // Note: Midterm/Final (components 5, 6) for this class are not graded yet
    ]);
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Grades', null, {});
  }
};
