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
   const classes = await queryInterface.sequelize.query(
      `SELECT class_id FROM Classes ORDER BY class_id;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (classes.length === 0) {
      console.log('No classes found. Skipping GradeComponents seed.');
      return;
    }

    const gradeComponents = [];
    
    // Create grade components for each class
    for (const cls of classes) {
      const classId = cls.class_id;
      
      // Standard grade structure
      gradeComponents.push(
        {
          class_id: classId,
          component_name: 'Attendance',
          component_type: 'attendance',
          weight: 0.10,
          max_score: 20,
          order_index: 1,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          class_id: classId,
          component_name: 'Mini Test',
          component_type: 'mini_test',
          weight: 0.10,
          max_score: 20,
          order_index: 2,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          class_id: classId,
          component_name: 'Assignment',
          component_type: 'assignment',
          weight: 0.10,
          max_score: 20,
          order_index: 3,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          class_id: classId,
          component_name: 'Lab Work',
          component_type: 'lab_work',
          weight: 0.10,
          max_score: 20,
          order_index: 4,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          class_id: classId,
          component_name: 'Midterm Exam',
          component_type: 'exam_midterm',
          weight: 0.30,
          max_score: 20,
          order_index: 5,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        },
        {
          class_id: classId,
          component_name: 'Final Exam',
          component_type: 'exam_final',
          weight: 0.30,
          max_score: 20,
          order_index: 6,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date()
        }
      );
    }
    
    if (gradeComponents.length > 0) {
      await queryInterface.bulkInsert('GradeComponents', gradeComponents, {});
      console.log(`Seeded ${gradeComponents.length} grade component records for ${classes.length} classes`);
    }
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('GradeComponents', null, {});
  }
};
