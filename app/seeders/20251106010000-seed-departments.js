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
    await queryInterface.bulkInsert('Departments', [
      {
        department_id: 1,
        department_code: 'IT',
        department_name: 'Information Technology',
        description: 'Department of Information Technology',
        phone: '024-1234-5601',
        email: 'it@university.edu.vn',
        location: 'Building A',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        department_id: 2,
        department_code: 'MATH',
        department_name: 'Mathematics',
        description: 'Department of Mathematics',
        phone: '024-1234-5602',
        email: 'math@university.edu.vn',
        location: 'Building B',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        department_id: 3,
        department_code: 'PHY',
        department_name: 'Physics',
        description: 'Department of Physics',
        phone: '024-1234-5603',
        email: 'phy@university.edu.vn',
        location: 'Building C',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        department_id: 4,
        department_code: 'CHEM',
        department_name: 'Chemistry',
        description: 'Department of Chemistry',
        phone: '024-1234-5604',
        email: 'chem@university.edu.vn',
        location: 'Building D',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      },
      {
        department_id: 5,
        department_code: 'ENG',
        department_name: 'Languages',
        description: 'Department of Languages',
        phone: '024-1234-5605',
        email: 'eng@university.edu.vn',
        location: 'Building E',
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      }
    ], {});
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Departments', null, {});
  }
};
