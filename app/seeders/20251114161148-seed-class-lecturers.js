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
      
      // Logic phân công giảng viên theo khoa
      let lecturerId;
      if (courseId <= 10) lecturerId = 7 + (index % 10); // IT: lecturers 7-16
      else if (courseId <= 15) lecturerId = 17 + (index % 4); // MATH: lecturers 17-20
      else if (courseId <= 18) lecturerId = 21 + (index % 2); // PHY: lecturers 21-22
      else if (courseId <= 20) lecturerId = 23 + (index % 2); // CHEM: lecturers 23-24
      else lecturerId = 25 + (index % 2); // ENG: lecturers 25-26
      
      classLecturers.push({
        class_id: cls.class_id,
        lecturer_id: lecturerId,
        is_primary: true, // Giảng viên chính
        assigned_by: 1, // Admin assigned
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