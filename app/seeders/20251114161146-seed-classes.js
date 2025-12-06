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
   const classes = [];
    let classId = 1;
    
    // Fall 2024 (semester_id: 3) - Create 30 classes
    const fall2024Courses = [1, 2, 3, 4, 5, 6, 7, 8, 11, 12, 13, 16, 17, 19, 21];
    
    fall2024Courses.forEach((courseId, idx) => {
      // Determine lecturer based on course department
      let lecturerId;
      if (courseId <= 10) lecturerId = 7 + (idx % 10); // IT lecturers
      else if (courseId <= 15) lecturerId = 17 + (idx % 4); // Math lecturers
      else if (courseId <= 18) lecturerId = 21 + (idx % 2); // Physics lecturers
      else if (courseId <= 20) lecturerId = 23 + (idx % 2); // Chemistry lecturers
      else lecturerId = 25 + (idx % 2); // English lecturers
      
      // Create 2 classes per course
      for (let i = 1; i <= 2; i++) {
        classes.push({
          class_id: classId++,
          course_id: courseId,
          semester_id: 3, // Fall 2024
          lecturer_id: lecturerId,
          class_code: `${['IT', 'IT', 'IT', 'IT', 'IT', 'IT', 'IT', 'IT', 'MATH', 'MATH', 'MATH', 'PHY', 'PHY', 'CHEM', 'ENG'][idx]}${String(courseId).padStart(3, '0')}-${String(i).padStart(2, '0')}`,
          class_name: `Lớp ${i}`,
          max_capacity: 50,
          current_enrollment: Math.floor(Math.random() * 50) + 1,
          class_type: i === 1 ? 'regular' : (i === 2 ? 'online' : 'hybrid'),
          class_status: 'in_progress',
          start_date: new Date('2024-09-01'),
          end_date: new Date('2024-12-20'),
          created_at: new Date(),
          updated_at: new Date()
        });
      }
    });
    
    await queryInterface.bulkInsert('Classes', classes, {});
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
