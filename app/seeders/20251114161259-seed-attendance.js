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
   await queryInterface.bulkInsert('Attendance', [
      {
        // attendance_id: 1
        class_id: 1,      // CSE101
        student_id: 3,    // Student
        schedule_id: 1,   // The Monday 7:00 AM schedule
        attendance_date: '2025-08-18', // First day of class
        session_number: 1,
        status: 'present',
        recorded_by: 2,   // Lecturer
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // attendance_id: 1
        class_id: 1,      // CSE101
        student_id: 4,    // Student2
        schedule_id: 1,   // The Monday 7:00 AM schedule
        attendance_date: '2025-08-18', // First day of class
        session_number: 1,
        status: 'absent',
        recorded_by: 2,   // Lecturer
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // attendance_id: 2
        class_id: 1,
        student_id: 3,
        schedule_id: 1,
        attendance_date: '2025-08-25', // Second week
        session_number: 2,
        status: 'absent', // Student was absent
        notes: 'No-show',
        recorded_by: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // attendance_id: 3
        class_id: 1,
        student_id: 3,
        schedule_id: 1,
        attendance_date: '2025-09-01', // Third week
        session_number: 3,
        status: 'late', // Student was late
        check_in_time: '2025-09-01T07:15:00', // Arrived at 7:15
        notes: 'Arrived 15 minutes late.',
        recorded_by: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // attendance_id: 3
        class_id: 1,
        student_id: 4,
        schedule_id: 1,
        attendance_date: '2025-09-01', // Third week
        session_number: 3,
        status: 'present', // Student was present
        check_in_time: '2025-09-01T07:15:00', // Arrived at 7:15
        notes: 'Arrived 15 minutes late.',
        recorded_by: 2,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // attendance_id: 4
        class_id: 1,
        student_id: 3,
        schedule_id: 1,
        attendance_date: '2025-09-08', // Fourth week
        session_number: 4,
        status: 'present',
        recorded_by: 2,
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
    await queryInterface.bulkDelete('Attendance', null, {});
  }
};
