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
   await queryInterface.bulkInsert('Courses', [
      {
        // course_id: 1
        course_code: 'CSE101',
        course_name: 'Introduction to Programming',
        department_id: 1,
        credits: 3,
        theory_hours: 30,
        practice_hours: 15,
        course_type: 'mandatory',
        level: 'beginner',
        description: 'Fundamental concepts of programming using Python.',
        learning_outcomes: 'Understand variables, loops, functions. Be able to write simple programs.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // course_id: 2
        course_code: 'CSE201',
        course_name: 'Data Structures and Algorithms',
        department_id: 1,
        credits: 4,
        theory_hours: 45,
        practice_hours: 15,
        course_type: 'elective',
        level: 'intermediate',
        description: 'Covers fundamental data structures (arrays, lists, trees, graphs) and algorithms.',
        learning_outcomes: 'Be able to implement and analyze common data structures.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // course_id: 3
        course_code: 'MATH101',
        course_name: 'Calculus I',
        department_id: 2,
        credits: 4,
        theory_hours: 60,
        practice_hours: 0,
        course_type: 'general', 
        level: 'beginner',
        description: 'Covers limits, derivatives, and basic integration.',
        learning_outcomes: 'Be able to solve differentiation and integration problems.',
        created_at: new Date(),
        updated_at: new Date()
      },
    ]);
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Courses', null, {});  
  }
};
