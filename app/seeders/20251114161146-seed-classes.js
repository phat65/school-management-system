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
   await queryInterface.bulkInsert('Classes', [
      {
        // class_id: 1
        // A class for the CURRENT semester (Fall 2025)
        course_id: 1, // 'Introduction to Programming'
        semester_id: 1, // 'Fall 2025'
        lecturer_id: 2, // 'Lecturer' user
        class_code: 'CSE101.1.2025F',
        class_name: 'Introduction to Programming (Section 1)',
        max_capacity: 60,
        class_status: 'in_progress', // Assumes semester is active
        start_date: new Date('2025-08-18'), // Match semester start
        end_date: new Date('2025-12-15'),   // Match semester end
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // class_id: 2
        // Another class for the CURRENT semester
        course_id: 2, // 'Data Structures and Algorithms'
        semester_id: 1, // 'Fall 2025'
        lecturer_id: 2, // 'Lecturer' user
        class_code: 'CSE201.1.2025F',
        class_name: 'Data Structures and Algorithms (Section 1)',
        max_capacity: 50,
        class_status: 'in_progress',
        start_date: new Date('2025-08-18'),
        end_date: new Date('2025-12-15'),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // class_id: 3
        // A business class for the CURRENT semester
        course_id: 3, // 'Principles of Marketing'
        semester_id: 1, // 'Fall 2025'
        lecturer_id: 2, // (Assuming same lecturer for demo)
        class_code: 'BA101.1.2025F',
        class_name: 'Principles of Marketing (Section 1)',
        max_capacity: 70,
        class_status: 'open', // Still open for enrollment
        start_date: new Date('2025-08-18'),
        end_date: new Date('2025-12-15'),
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // class_id: 4
        // A class from a PAST semester (for historical data)
        course_id: 1, // 'Introduction to Programming'
        semester_id: 3, // 'Spring 2025' (the past semester)
        lecturer_id: 2, 
        class_code: 'CSE101.1.2025S',
        class_name: 'Introduction to Programming (Section 1)',
        max_capacity: 50,
        class_status: 'completed', // This class is finished
        start_date: new Date('2025-01-20'), // Match past semester start
        end_date: new Date('2025-05-19'),   // Match past semester end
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
    await queryInterface.bulkDelete('Classes', null, {});
  }
};
