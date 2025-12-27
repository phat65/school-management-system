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
      `SELECT c.class_id, c.class_status, c.semester_id, c.class_code 
       FROM Classes c 
       ORDER BY c.class_id;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    if (classes.length === 0) {
      console.log('No classes found. Skipping enrollment seed.');
      return;
    }

    const enrollments = [];
    const enrollmentCount = {}; // Track enrollment per class
    
    // Initialize enrollment count
    classes.forEach(cls => {
      enrollmentCount[cls.class_id] = 0;
    });
    
    // Separate classes by status for better enrollment logic
    const completedClasses = classes.filter(c => c.class_status === 'completed');
    const inProgressClasses = classes.filter(c => c.class_status === 'in_progress');
    const planningClasses = classes.filter(c => c.class_status === 'planning');

    // Enroll 100 students
    for (let studentId = 35; studentId <= 134; studentId++) {
      const numClasses = Math.floor(Math.random() * 3) + 4; // 4-6 classes
      const enrolledClasses = new Set();
      
      // Priority: Enroll in completed classes first, then in_progress
      const availableClasses = [
        ...completedClasses.filter(c => enrollmentCount[c.class_id] < 60),
        ...inProgressClasses.filter(c => enrollmentCount[c.class_id] < 60),
        // Only 10% chance to enroll in planning classes
        ...(Math.random() < 0.1 ? planningClasses.filter(c => enrollmentCount[c.class_id] < 60) : [])
      ];
      
      // Shuffle for randomness
      const shuffledClasses = availableClasses.sort(() => Math.random() - 0.5);
      
      for (const cls of shuffledClasses) {
        if (enrolledClasses.size >= numClasses) break;
        
        const classId = cls.class_id;
        
        // Skip if already enrolled or class is full
        if (!enrolledClasses.has(classId) && enrollmentCount[classId] < 60) {
          enrolledClasses.add(classId);
          enrollmentCount[classId]++;
          
          // Determine enrollment details based on class status
          let enrollmentStatus = 'enrolled';
          let completionDate = null;
          let enrollmentDate = new Date('2025-10-10');
          
          if (cls.class_status === 'completed') {
            enrollmentStatus = 'completed';
            completionDate = new Date('2025-12-31');
            enrollmentDate = new Date('2025-10-10');
          } else if (cls.class_status === 'in_progress') {
            enrollmentDate = new Date('2025-12-25');
          } else if (cls.class_status === 'planning') {
            enrollmentDate = new Date('2026-03-05');
          }
          
          // Component grades vary by class status
          let gradeProb = 0;
          if (cls.class_status === 'completed') {
            gradeProb = 0.98; // 98% have grades
          } else if (cls.class_status === 'in_progress') {
            gradeProb = 0.60; // 60% have partial grades
          } else {
            gradeProb = 0; // No grades yet
          }
          
          // Component scores on 5.00 - 20.00 scale
          const miniTest = Math.random() < gradeProb ? Number((Math.random() * 15 + 5).toFixed(2)) : null;
          const assignment = Math.random() < gradeProb ? Number((Math.random() * 15 + 5).toFixed(2)) : null;
          const labWork = Math.random() < (gradeProb - 0.05) ? Number((Math.random() * 15 + 5).toFixed(2)) : null;
          const midtermGrade = Math.random() < gradeProb ? Number((Math.random() * 15 + 5).toFixed(2)) : null;
          
          // Final grade only for completed classes
          const finalGrade = cls.class_status === 'completed' && Math.random() < 0.95 ? 
                            Number((Math.random() * 15 + 5).toFixed(2)) : null;
          
          // Attendance
          let totalSessions = 0;
          let attendedSessions = 0;
          let attendanceRate = null;
          
          if (cls.class_status === 'completed') {
            totalSessions = 15;
            attendedSessions = (Math.random() * 3 + 12).toFixed(1); // 12-15
            attendanceRate = ((attendedSessions / totalSessions) * 100).toFixed(2);
          } else if (cls.class_status === 'in_progress') {
            totalSessions = 15;
            attendedSessions = (Math.random() * 3 + 5).toFixed(1); // 5-8 (semester đang giữa chừng)
            attendanceRate = ((attendedSessions / totalSessions) * 100).toFixed(2);
          }
          
          enrollments.push({
            student_id: studentId,
            class_id: classId,
            enrollment_status: enrollmentStatus,
            enrollment_type: 'regular',
            enrollment_date: enrollmentDate,
            completion_date: completionDate,
            
            // Component grades
            mini_test_grade: miniTest,
            assignment_grade: assignment,
            lab_work_grade: labWork,
            midterm_grade: midtermGrade,
            final_grade: finalGrade,
            
            // Attendance
            total_sessions: totalSessions,
            attended_sessions: attendedSessions,
            attendance_rate: attendanceRate,
            
            created_at: new Date(),
            updated_at: new Date()
          });
        }
      }
    }
    
    if (enrollments.length > 0) {
      await queryInterface.bulkInsert('Enrollment', enrollments, {});
      console.log(`✓ Seeded ${enrollments.length} enrollment records`);

      // Update current_enrollment for all classes
      await queryInterface.sequelize.query(`
        UPDATE Classes c
        SET current_enrollment = (
          SELECT COUNT(*) 
          FROM Enrollment e 
          WHERE e.class_id = c.class_id 
          AND e.enrollment_status IN ('enrolled', 'completed')
        ),
        updated_at = NOW();
      `);
      
      console.log('✓ Updated current_enrollment for all classes');
      
      // Show enrollment statistics by semester
      const stats = await queryInterface.sequelize.query(`
        SELECT 
          s.semester_name,
          s.semester_code,
          c.class_status,
          COUNT(DISTINCT c.class_id) as total_classes,
          SUM(c.current_enrollment) as total_enrollments,
          ROUND(AVG(c.current_enrollment), 2) as avg_per_class,
          ROUND(AVG(c.current_enrollment / c.max_capacity * 100), 2) as avg_fill_rate
        FROM Semesters s
        JOIN Classes c ON s.semester_id = c.semester_id
        GROUP BY s.semester_id, c.class_status
        ORDER BY s.semester_id, c.class_status;
      `, { type: queryInterface.sequelize.QueryTypes.SELECT });
      
      console.log('\n📊 Enrollment statistics by semester:');
      console.table(stats);
    }
  },

  async down (queryInterface, Sequelize) {
    /**
     * Add commands to revert seed here.
     *
     * Example:
     * await queryInterface.bulkDelete('People', null, {});
     */
    await queryInterface.bulkDelete('Enrollment', null, {});
  }
};
