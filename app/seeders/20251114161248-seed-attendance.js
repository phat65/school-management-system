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

    const attendances = [];
    let attendanceId = 1;

    // BƯỚC 3: Tạo attendance cho từng class
    for (let classId = 1; classId <= 30; classId++) {
      // Lấy danh sách sinh viên thực sự đăng ký lớp này
      const classEnrollments = enrollmentsByClass[classId] || [];
      
      if (classEnrollments.length === 0) {
        continue;
      }

      // Get schedule_id for this class (2 schedules per class)
      const schedule1 = (classId - 1) * 2 + 1;
      const schedule2 = (classId - 1) * 2 + 2;

      // Tạo 10 attendance sessions (5 weeks, 2 sessions per week)
      for (let session = 0; session < 10; session++) {
        const attendanceDate = new Date('2024-09-01');
        attendanceDate.setDate(attendanceDate.getDate() + session * 3); // Every 3 days

        const scheduleId = session % 2 === 0 ? schedule1 : schedule2;

        classEnrollments.forEach(enrollment => {
          const studentId = enrollment.student_id;

          // Random attendance status
          let status = 'present';
          const rand = Math.random();
          if (rand > 0.95) status = 'late';
          else if (rand > 0.85) status = 'absent';

          attendances.push({
            attendance_id: attendanceId++,
            class_id: classId,
            student_id: studentId,
            schedule_id: scheduleId,
            attendance_date: attendanceDate,
            session_number: session + 1,
            status: status,
            check_in_time: status !== 'absent' 
              ? new Date(attendanceDate.getTime() + Math.random() * 3600000) 
              : null,
            notes: status === 'absent' ? 'Không có phép' : null,
            recorded_by: 7 + (classId % 20), // Lecturer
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
