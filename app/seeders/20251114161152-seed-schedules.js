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
   await queryInterface.bulkInsert('Schedules', [
      // CURRENT Semester
      {
        // schedule_id: 1
        // Class 1: CSE101 (Lecture)
        class_id: 1,
        day_of_week: 1, // Monday
        start_time: '07:00:00',
        end_time: '09:50:00',
        effective_from: '2025-08-18', // Start of Fall 2025
        effective_to: '2025-12-31',
        room: 'A1-201',
        building: 'Building A1',
        schedule_type: 'lecture',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // schedule_id: 2
        // Class 1: CSE101 (Lab)
        class_id: 1,
        day_of_week: 3, // Wednesday
        start_time: '13:00:00',
        end_time: '14:50:00',
        effective_from: '2025-08-18',
        effective_to: '2025-12-31',
        room: 'A1-LAB',
        building: 'Building A1',
        schedule_type: 'lab', // Lab session
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // schedule_id: 3
        // Class 2: CSE201 (Lecture)
        class_id: 2,
        day_of_week: 2, // Tuesday
        start_time: '09:00:00',
        end_time: '11:50:00',
        effective_from: '2025-08-18',
        effective_to: '2025-12-31',
        room: 'A1-202',
        building: 'Building A1',
        schedule_type: 'lecture',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // schedule_id: 4
        // Class 3: BA101 (Lecture)
        class_id: 3,
        day_of_week: 4, // Thursday
        start_time: '13:00:00',
        end_time: '15:50:00',
        effective_from: '2025-08-18',
        effective_to: '2025-12-31',
        room: 'B2-301',
        building: 'Building B2',
        schedule_type: 'lecture',
        is_active: false,
        created_at: new Date(),
        updated_at: new Date()
      },

      //PAST Semester 
      {
        // schedule_id: 5
        // Class 4: CSE101 (Spring 2025)
        class_id: 4,
        day_of_week: 1, // Monday
        start_time: '07:00:00',
        end_time: '09:50:00',
        effective_from: '2025-01-20', // Start of Spring 2025
        effective_to: '2025-05-19',   // End of Spring 2025
        room: 'A1-201',
        building: 'Building A1',
        schedule_type: 'lecture',
        is_active: false, // This schedule is no longer active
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
    await queryInterface.bulkDelete('Schedules', null, {});
  }
};
