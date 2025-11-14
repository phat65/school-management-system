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
   await queryInterface.bulkInsert('GradeComponents', [
      // Components for Class 1: CSE101 (Current)
      // Total Weight: 0.10 + 0.30 + 0.60 = 1.00
      {
        // component_id: 1
        class_id: 1,
        component_name: 'Attendance',
        component_type: 'attendance',
        weight: 0.10, // 10%
        max_score: 10.00, // Overrides default 20
        order_index: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // component_id: 2
        class_id: 1,
        component_name: 'Midterm Exam',
        component_type: 'exam',
        weight: 0.30, // 30%
        max_score: 10.00,
        exam_date: '2025-10-08', // From Semesters seeder
        order_index: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // component_id: 3
        class_id: 1,
        component_name: 'Final Exam',
        component_type: 'exam',
        weight: 0.60, // 60%
        max_score: 10.00,
        exam_date: '2025-12-10', // From Semesters seeder
        order_index: 3,
        created_at: new Date(),
        updated_at: new Date()
      },

      //Components for Class 2: CSE201 (Current)
      // Total Weight: 0.20 + 0.40 + 0.40 = 1.00
      {
        // component_id: 4
        class_id: 2,
        component_name: 'Assignment 1',
        component_type: 'assignment',
        weight: 0.20, // 20%
        max_score: 10.00,
        due_date: '2025-09-30',
        order_index: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // component_id: 5
        class_id: 2,
        component_name: 'Midterm Project',
        component_type: 'project',
        weight: 0.40, // 40%
        max_score: 10.00,
        due_date: '2025-10-20',
        order_index: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // component_id: 6
        class_id: 2,
        component_name: 'Final Exam',
        component_type: 'exam',
        weight: 0.40, // 40%
        max_score: 10.00,
        exam_date: '2025-12-11',
        order_index: 3,
        created_at: new Date(),
        updated_at: new Date()
      },

      //Components for Class 4: CSE101 (Past)
      // Total Weight: 0.40 + 0.60 = 1.00
      {
        // component_id: 7
        class_id: 4,
        component_name: 'Midterm Exam',
        component_type: 'exam',
        weight: 0.40, // 40%
        max_score: 10.00,
        exam_date: '2025-03-12', // Past date
        order_index: 1,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // component_id: 8
        class_id: 4,
        component_name: 'Final Exam',
        component_type: 'exam',
        weight: 0.60, // 60%
        max_score: 10.00,
        exam_date: '2025-05-14', // Past date
        order_index: 2,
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
    await queryInterface.bulkDelete('GradeComponents', null, {});
  }
};
