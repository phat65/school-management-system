'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up (queryInterface, Sequelize) {
    const classes = await queryInterface.sequelize.query(
      `SELECT class_id, course_id FROM Classes ORDER BY class_id;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    const classLecturers = [];
    
    classes.forEach((cls, index) => {
      const courseId = cls.course_id;

      // Assign lecturer based on course -> department mapping.
      // Lecturer user_id ranges (from seed-lecturer):
      // dept1 (IT): 7..16  (10 lecturers)
      // dept2 (MATH): 17..22 (6 lecturers)
      // dept3 (PHY): 23..26 (4 lecturers)
      // dept4 (CHEM): 27..30 (4 lecturers)
      // dept5 (ENG): 31..34 (4 lecturers)

      let lecturerId;
      if ([1,2,3,4,5,6,7,8,9,10,24,25,26,27].includes(courseId)) {
        const base = 7; const count = 10; lecturerId = base + (index % count);
      } else if ([11,12,13,14,15,28,29].includes(courseId)) {
        const base = 17; const count = 6; lecturerId = base + (index % count);
      } else if ([16,17,18,30,31].includes(courseId)) {
        const base = 23; const count = 4; lecturerId = base + (index % count);
      } else if ([19,20,32,33].includes(courseId)) {
        const base = 27; const count = 4; lecturerId = base + (index % count);
      } else {
        const base = 31; const count = 4; lecturerId = base + (index % count);
      }

      classLecturers.push({
        class_id: cls.class_id,
        lecturer_id: lecturerId,
        is_primary: true,
        assigned_by: 1,
        notes: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date()
      });
    });
    
    await queryInterface.bulkInsert('ClassLecturers', classLecturers, {});
  },

  async down (queryInterface, Sequelize) {
    await queryInterface.bulkDelete('ClassLecturers', null, {});
  }
};