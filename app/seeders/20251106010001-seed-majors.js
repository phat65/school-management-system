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
    // IT Majors (Department 1)
    { major_id: 1, major_code: 'SE', major_name: 'Software Engineering', department_id: 1, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 2, major_code: 'AI', major_name: 'Artificial Intelligence', department_id: 1, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 3, major_code: 'IS', major_name: 'Information Systems', department_id: 1, degree_type: 'PhD', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 4, major_code: 'CS', major_name: 'Computer Science', department_id: 1, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },

    // Math Majors (Department 2)
    { major_id: 5, major_code: 'MATH', major_name: 'Mathematics', department_id: 2, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 6, major_code: 'STAT', major_name: 'Statistics', department_id: 2, degree_type: 'PhD', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 10, major_code: 'AM', major_name: 'Applied Mathematics', department_id: 2, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 11, major_code: 'CM', major_name: 'Computational Mathematics', department_id: 2, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },

    // Physics Majors (Department 3)
    { major_id: 7, major_code: 'PHY', major_name: 'Physics', department_id: 3, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 12, major_code: 'AP', major_name: 'Applied Physics', department_id: 3, degree_type: 'Master', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 13, major_code: 'AST', major_name: 'Astrophysics', department_id: 3, degree_type: 'PhD', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 14, major_code: 'BIOPHY', major_name: 'Biophysics', department_id: 3, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },

    // Chemistry Majors (Department 4)
    { major_id: 8, major_code: 'CHEM', major_name: 'Chemistry', department_id: 4, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 15, major_code: 'BIOCHEM', major_name: 'Biochemistry', department_id: 4, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 16, major_code: 'INDCH', major_name: 'Industrial Chemistry', department_id: 4, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 17, major_code: 'CHEMENG', major_name: 'Chemical Engineering', department_id: 4, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },

    // Languages Majors (Department 5)
    { major_id: 9, major_code: 'ENG', major_name: 'English Language', department_id: 5, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 18, major_code: 'ENGLIT', major_name: 'English Literature', department_id: 5, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 19, major_code: 'TESOL', major_name: 'TESOL', department_id: 5, degree_type: 'Master', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() },
    { major_id: 20, major_code: 'TRANS', major_name: 'Translation & Interpretation', department_id: 5, degree_type: 'Bachelor', required_credits: 120, duration_years: 4, is_active: true, created_at: new Date(), updated_at: new Date() }
    ], {});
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
