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
   await queryInterface.bulkInsert('Majors', [
      {
        // major_id: 1
        major_code: 'SE',
        major_name: 'Software Engineering',
        department_id: 1,
        degree_type: 'Bachelor',
        required_credits: 120,
        duration_years: 4,
        description: 'In-depth training for software development engineers.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // major_id: 2
        major_code: 'ICT',
        major_name: 'Information communicate and technologi',
        department_id: 1, 
        degree_type: 'Bachelor',
        required_credits: 120,
        duration_years: 4,
        description: 'Development app and web app.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // major_id: 3
        major_code: 'CS',
        major_name: 'Computer Science',
        department_id: 1,
        degree_type: 'Bachelor',
        required_credits: 120,
        duration_years: 4,
        description: 'Focuses on the theoretical foundations of computation.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // major_id: 4
        major_code: 'MATH',
        major_name: 'Applied Mathematics',
        department_id: 2, 
        degree_type: 'Bachelor',
        required_credits: 120,
        duration_years: 4,
        description: 'Application of mathematics to various fields.',
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        // major_id: 5
        major_code: 'PHYS',
        major_name: 'Engineering Physics',
        department_id: 2, 
        degree_type: 'Bachelor',
        required_credits: 120,
        duration_years: 4,
        description: 'Intersection of physics, engineering, and mathematics.',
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
      await queryInterface.bulkDelete('Majors', null, {});
    
  }
};
