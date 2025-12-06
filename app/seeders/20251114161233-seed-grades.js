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
   const grades = [];
    let gradeId = 1;
    
    // Get all enrollments and create grades for each component
    // Assuming we have enrollments, we need to create grades for components
    // This is a simplified version - in real scenario, query enrollments first
    
    for (let enrollmentId = 1; enrollmentId <= 500; enrollmentId++) {
      // Each enrollment has 4 grade components (1-4, 5-8, 9-12, etc.)
      const classId = ((enrollmentId - 1) % 30) + 1;
      const baseComponentId = (classId - 1) * 4 + 1;
      
      for (let i = 0; i < 4; i++) {
        const componentId = baseComponentId + i;
        const score = Math.random() < 0.9 ? (Math.random() * 4 + 6).toFixed(2) : null;
        
        grades.push({
          grade_id: gradeId++,
          enrollment_id: enrollmentId,
          component_id: componentId,
          score: score,
          graded_by: 7 + (classId % 20), // Lecturer who teaches the class
          graded_at: score ? new Date() : null,
          feedback: score && parseFloat(score) >= 8 ? 'Good job!' : (score && parseFloat(score) < 6 ? 'Need improvement' : null),
          created_at: new Date(),
          updated_at: new Date()
        });
      }
    }
    
    await queryInterface.bulkInsert('Grades', grades, {});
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
