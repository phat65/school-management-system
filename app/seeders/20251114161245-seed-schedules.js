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
   const schedules = [];
    let scheduleId = 1;
    
    const rooms = ['A101', 'A102', 'A103', 'A201', 'A202', 'B101', 'B102', 'B201', 'C101', 'C102'];
    const buildings = ['Building A', 'Building B', 'Building C'];
    const timeSlots = [
      { start: '07:00:00', end: '08:50:00' },
      { start: '09:00:00', end: '10:50:00' },
      { start: '13:00:00', end: '14:50:00' },
      { start: '15:00:00', end: '16:50:00' }
    ];
    
    // Create schedules for each class (30 classes)
    for (let classId = 1; classId <= 30; classId++) {
      // Each class has 2 sessions per week (e.g., Monday + Thursday)
      const days = [
        [1, 4], // Monday + Thursday
        [2, 5], // Tuesday + Friday
        [3, 6]  // Wednesday + Saturday
      ];
      
      const dayPair = days[classId % 3];
      const timeSlot = timeSlots[classId % 4];
      const room = rooms[classId % 10];
      const building = buildings[Math.floor((classId % 10) / 4)];
      
      dayPair.forEach(day => {
        schedules.push({
          schedule_id: scheduleId++,
          class_id: classId,
          day_of_week: day,
          start_time: timeSlot.start,
          end_time: timeSlot.end,
          effective_from: new Date('2024-09-01'),
          effective_to: new Date('2024-12-20'),
          room: room,
          building: building,
          campus: 'Main Campus',
          schedule_type: 'lecture',
          is_active: true,
          is_online: classId % 5 === 0, // Every 5th class is online
          online_meeting_url: classId % 5 === 0 ? `https://meet.university.edu/class-${classId}` : null,
          created_at: new Date(),
          updated_at: new Date()
        });
      });
    }
    
    await queryInterface.bulkInsert('Schedules', schedules, {});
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
