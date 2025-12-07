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
   const reads = [];
    let readId = 1;
    
    // Simulate students reading system announcements
    for (let studentId = 27; studentId <= 126; studentId++) {
      if (Math.random() < 0.7) {
        // Read announcement 1 and 2 (system announcements)
        reads.push(
          {
            read_id: readId++,
            announcement_id: 1,
            user_id: studentId,
            read_at: new Date('2024-12-02')
          },
          {
            read_id: readId++,
            announcement_id: 2,
            user_id: studentId,
            read_at: new Date('2024-11-21')
          }
        );
      }
    }
    
    // Simulate students reading class announcements (higher rate - 90%)
    for (let classId = 1; classId <= 10; classId++) {
      const announcementId = 7 + (classId - 1) * 2;
      
      const numStudentsToSelect = Math.floor(Math.random() * 21) + 30; // 30-50 students
      
      const studentIdsForRead = new Set();
      while (studentIdsForRead.size < numStudentsToSelect) {
        const randomStudentId = 27 + Math.floor(Math.random() * 100);
        studentIdsForRead.add(randomStudentId);
      }
      
      studentIdsForRead.forEach(studentId => {
        if (Math.random() < 0.9) {
          reads.push({
            read_id: readId++,
            announcement_id: announcementId,
            user_id: studentId,
            read_at: new Date('2024-11-02')
          });
        }
      });
    }
    
    await queryInterface.bulkInsert('AnnouncementReads', reads, {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('AnnouncementReads', null, {});
  }
};
