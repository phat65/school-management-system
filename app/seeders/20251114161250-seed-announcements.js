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
   await queryInterface.bulkInsert('Announcements', [
      {
        // announcement_id: 1
        // Global announcement from Admin
        class_id: null, // NULL means it's a global announcement
        title: 'Welcome to the new school year!',
        content: 'Welcome to the Fall 2025 semester. Please check your schedules and enrollment details. Good luck!',
        announcement_type: 'general',
        created_by: 1, // Assuming user_id 1 is the Admin
        target_role: 'all', // For everyone
        priority: 'normal',
        is_published: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // announcement_id: 2
        // Class-specific announcement from Lecturer
        class_id: 1, // For class CSE101
        title: 'CSE101 Midterm Exam Schedule',
        content: 'Reminder: The midterm exam for CSE101 will be held on Wednesday, October 8th, as planned. Please review chapters 1-4.',
        announcement_type: 'exam',
        created_by: 2, // Assuming user_id 2 is the Lecturer
        target_role: 'students', // Only for students in this class
        priority: 'high',
        is_published: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // announcement_id: 3
        // A draft announcement (not published)
        class_id: 2, // For class CSE201
        title: 'Draft: Project Guidelines',
        content: 'Project guidelines will be uploaded soon...',
        announcement_type: 'assignment',
        created_by: 2, // Assuming user_id 2 is the Lecturer
        target_role: 'students',
        priority: 'normal',
        is_published: false, // This is a draft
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
    await queryInterface.bulkDelete('Announcements', null, {});
  }
};
