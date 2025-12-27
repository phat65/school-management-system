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
    // IT Courses
    { course_id: 1, course_code: 'IT101', course_name: 'Introduction to Programming', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'beginner', description: 'Introductory programming concepts', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 2, course_code: 'IT102', course_name: 'Data Structures', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'intermediate', description: 'Data structures and algorithms', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 3, course_code: 'IT103', course_name: 'Database Fundamentals', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'intermediate', description: 'Database design and SQL', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 4, course_code: 'IT201', course_name: 'Object-Oriented Programming', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'intermediate', description: 'OOP concepts and Java', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 5, course_code: 'IT202', course_name: 'Web Development', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'intermediate', description: 'Frontend and backend web development', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 6, course_code: 'IT203', course_name: 'Computer Networks', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'intermediate', description: 'Networking principles and protocols', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 7, course_code: 'IT301', course_name: 'Artificial Intelligence', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'elective', level: 'advanced', description: 'Introduction to AI', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 8, course_code: 'IT302', course_name: 'Machine Learning', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'elective', level: 'advanced', description: 'Machine Learning fundamentals', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 9, course_code: 'IT303', course_name: 'Cloud Computing', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'elective', level: 'advanced', description: 'Cloud platforms and services', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 10, course_code: 'IT304', course_name: 'Blockchain', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'elective', level: 'advanced', description: 'Blockchain technology and applications', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 24, course_code: 'IT305', course_name: 'Algorithms', department_id: 1, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'mandatory', level: 'intermediate', description: 'Algorithm design and analysis', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 25, course_code: 'IT306', course_name: 'Operating Systems', department_id: 1, credits: 3, theory_hours: 45, practice_hours: 15, course_type: 'mandatory', level: 'intermediate', description: 'OS principles and design', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 26, course_code: 'IT307', course_name: 'Mobile Development', department_id: 1, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'elective', level: 'intermediate', description: 'Mobile app development for Android/iOS', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 27, course_code: 'IT308', course_name: 'DevOps', department_id: 1, credits: 2, theory_hours: 20, practice_hours: 20, course_type: 'elective', level: 'intermediate', description: 'CI/CD and deployment practices', is_active: true, created_at: new Date(), updated_at: new Date() },

    // Math Courses
    { course_id: 11, course_code: 'MATH101', course_name: 'Advanced Mathematics I', department_id: 2, credits: 4, theory_hours: 45, practice_hours: 15, course_type: 'mandatory', level: 'beginner', description: 'Advanced calculus and analysis I', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 12, course_code: 'MATH102', course_name: 'Advanced Mathematics II', department_id: 2, credits: 4, theory_hours: 45, practice_hours: 15, course_type: 'mandatory', level: 'intermediate', description: 'Advanced calculus and analysis II', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 13, course_code: 'MATH201', course_name: 'Linear Algebra', department_id: 2, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'mandatory', level: 'intermediate', description: 'Matrix theory and vector spaces', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 14, course_code: 'MATH202', course_name: 'Probability and Statistics', department_id: 2, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'mandatory', level: 'intermediate', description: 'Probability models and statistical inference', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 15, course_code: 'MATH301', course_name: 'Discrete Mathematics', department_id: 2, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'elective', level: 'advanced', description: 'Logic, combinatorics, and graph theory', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 28, course_code: 'MATH302', course_name: 'Numerical Analysis', department_id: 2, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'elective', level: 'advanced', description: 'Numerical methods for scientific computing', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 29, course_code: 'MATH303', course_name: 'Complex Analysis', department_id: 2, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'elective', level: 'advanced', description: 'Functions of a complex variable', is_active: true, created_at: new Date(), updated_at: new Date() },

    // Physics Courses
    { course_id: 16, course_code: 'PHY101', course_name: 'General Physics I', department_id: 3, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'general', level: 'beginner', description: 'Mechanics and waves', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 17, course_code: 'PHY102', course_name: 'General Physics II', department_id: 3, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'general', level: 'beginner', description: 'Electricity and magnetism', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 18, course_code: 'PHY201', course_name: 'Electromagnetism', department_id: 3, credits: 3, theory_hours: 45, practice_hours: 15, course_type: 'mandatory', level: 'intermediate', description: 'Electromagnetic theory', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 30, course_code: 'PHY202', course_name: 'Quantum Mechanics', department_id: 3, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'elective', level: 'advanced', description: 'Introduction to quantum theory', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 31, course_code: 'PHY203', course_name: 'Thermodynamics', department_id: 3, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'elective', level: 'intermediate', description: 'Thermodynamics and statistical mechanics', is_active: true, created_at: new Date(), updated_at: new Date() },

    // Chemistry Courses
    { course_id: 19, course_code: 'CHEM101', course_name: 'General Chemistry', department_id: 4, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'general', level: 'beginner', description: 'Foundations of chemistry', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 20, course_code: 'CHEM201', course_name: 'Organic Chemistry', department_id: 4, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'intermediate', description: 'Structure and reactions of organic compounds', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 32, course_code: 'CHEM202', course_name: 'Analytical Chemistry', department_id: 4, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'elective', level: 'intermediate', description: 'Quantitative analysis techniques', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 33, course_code: 'CHEM203', course_name: 'Physical Chemistry', department_id: 4, credits: 3, theory_hours: 45, practice_hours: 0, course_type: 'elective', level: 'advanced', description: 'Thermodynamics and kinetics in chemistry', is_active: true, created_at: new Date(), updated_at: new Date() },

    // English Courses
    { course_id: 21, course_code: 'ENG101', course_name: 'English I', department_id: 5, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'general', level: 'beginner', description: 'Basic English communication', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 22, course_code: 'ENG102', course_name: 'English II', department_id: 5, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'general', level: 'beginner', description: 'Intermediate English skills', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 23, course_code: 'ENG201', course_name: 'Technical English', department_id: 5, credits: 3, theory_hours: 30, practice_hours: 30, course_type: 'mandatory', level: 'intermediate', description: 'English for academic and technical contexts', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 34, course_code: 'ENG202', course_name: 'Academic Writing', department_id: 5, credits: 2, theory_hours: 20, practice_hours: 20, course_type: 'elective', level: 'intermediate', description: 'Academic writing and research communication', is_active: true, created_at: new Date(), updated_at: new Date() },
    { course_id: 35, course_code: 'ENG203', course_name: 'English for Specific Purposes', department_id: 5, credits: 2, theory_hours: 20, practice_hours: 20, course_type: 'elective', level: 'intermediate', description: 'English tailored to professional fields', is_active: true, created_at: new Date(), updated_at: new Date() }
   ], {});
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
