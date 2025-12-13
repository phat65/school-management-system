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
    const enrollments = await queryInterface.sequelize.query(
      `SELECT enrollment_id, student_id, class_id FROM Enrollment WHERE enrollment_status = 'enrolled'`,
      { type: Sequelize.QueryTypes.SELECT }
    );

    // BƯỚC 2: Group enrollments by class_id
    const enrollmentsByClass = {};
    enrollments.forEach(enrollment => {
      if (!enrollmentsByClass[enrollment.class_id]) {
        enrollmentsByClass[enrollment.class_id] = [];
      }
      enrollmentsByClass[enrollment.class_id].push(enrollment);
    });

    // Generate a much smaller set of attendance data for testing/dev
    const attendances = [];
    let attendanceId = 1;

    // Produce data only for first 5 classes, up to 3 sessions each, and up to 5 students per class
    for (let classId = 1; classId <= 5; classId++) {
      const classEnrollments = enrollmentsByClass[classId] || [];
      if (classEnrollments.length === 0) continue;

      // limit to first 5 enrolled students for this seed
      const limitedEnrollments = classEnrollments.slice(0, 5);

      // simple schedule ids (if you have schedules seeded, these may be valid; otherwise null)
      const schedule1 = (classId - 1) * 2 + 1;
      const schedule2 = (classId - 1) * 2 + 2;

      for (let session = 0; session < 3; session++) {
        const attendanceDate = new Date('2025-09-01');
        attendanceDate.setDate(attendanceDate.getDate() + session * 7); // weekly

        const scheduleId = session % 2 === 0 ? schedule1 : schedule2;

        limitedEnrollments.forEach(enrollment => {
          const studentId = enrollment.student_id;

          // default to present (no randomness) to keep seed predictable
          const status = 'present';

          attendances.push({
            attendance_id: attendanceId++,
            class_id: classId,
            student_id: studentId,
            schedule_id: scheduleId,
            attendance_date: attendanceDate,
            session_number: session + 1,
            status: status,
            check_in_time: null,
            notes: null,
            recorded_by: 7,
            recorded_at: new Date(),
            updated_at: new Date(),
            created_at: new Date()
          });
        });
      }
    }

    
    // Insert in batches to avoid memory issues
    const batchSize = 1000;
    for (let i = 0; i < attendances.length; i += batchSize) {
      const batch = attendances.slice(i, i + batchSize);
      await queryInterface.bulkInsert('Attendance', batch, {});
    }
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Attendance', null, {});
  }
};
