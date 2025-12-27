'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Assign head lecturer for each department
     * Based on existing seed data:
     * - Department 1 (IT): Lecturers 7-16 (10 lecturers)
     * - Department 2 (MATH): Lecturers 17-22 (6 lecturers)
     * - Department 3 (PHY): Lecturers 23-26 (4 lecturers)
     * - Department 4 (CHEM): Lecturers 27-30 (4 lecturers)
     * - Department 5 (ENG): Lecturers 31-34 (4 lecturers)
     */

    // Get all departments
    const departments = await queryInterface.sequelize.query(
      `SELECT department_id, department_code, department_name FROM Departments ORDER BY department_id;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    // Get all lecturers with their departments
    const lecturers = await queryInterface.sequelize.query(
      `SELECT l.user_id, l.lecturer_code, l.department_id, l.academic_rank, u.full_name
       FROM Lecturers l
       JOIN Users u ON l.user_id = u.user_id
       WHERE l.is_active = true
       ORDER BY l.department_id, l.user_id;`,
      { type: queryInterface.sequelize.QueryTypes.SELECT }
    );

    // Group lecturers by department
    const lecturersByDept = {};
    lecturers.forEach(lec => {
      if (!lecturersByDept[lec.department_id]) {
        lecturersByDept[lec.department_id] = [];
      }
      lecturersByDept[lec.department_id].push(lec);
    });

    const updates = [];
    const assignments = [];

    // Assign head lecturer for each department
    departments.forEach(dept => {
      const deptLecturers = lecturersByDept[dept.department_id];

      // Priority order for selecting head:
      // 1. Professor
      // 2. Associate Professor
      // 3. Senior Lecturer
      // 4. First lecturer (fallback)
      
      const rankPriority = {
        'Professor': 4,
        'Associate Professor': 3,
        'Senior Lecturer': 2,
        'Lecturer': 1
      };

      // Sort by academic rank (highest first), then by user_id (lowest = earliest hire)
      const sortedLecturers = deptLecturers.sort((a, b) => {
        const rankDiff = (rankPriority[b.academic_rank] || 0) - (rankPriority[a.academic_rank] || 0);
        if (rankDiff !== 0) return rankDiff;
        return a.user_id - b.user_id; // Earlier user_id = seniority
      });

      const headLecturer = sortedLecturers[0];

      updates.push({
        department_id: dept.department_id,
        head_lecturer_id: headLecturer.user_id
      });

      assignments.push({
        department: dept.department_name,
        department_code: dept.department_code,
        head_name: headLecturer.full_name,
        head_code: headLecturer.lecturer_code,
        rank: headLecturer.academic_rank,
        total_lecturers: deptLecturers.length
      });
    });

    // Execute updates
    for (const update of updates) {
      await queryInterface.sequelize.query(`
        UPDATE Departments
        SET head_lecturer_id = :head_lecturer_id,
            updated_at = NOW()
        WHERE department_id = :department_id;
      `, {
        replacements: update,
        type: queryInterface.sequelize.QueryTypes.UPDATE
      });
    }
  },

  async down(queryInterface, Sequelize) {
    /**
     * Revert head lecturer assignments
     */
    await queryInterface.sequelize.query(`
      UPDATE Departments
      SET head_lecturer_id = NULL,
          updated_at = NOW()
      WHERE head_lecturer_id IS NOT NULL;
    `);
  }
};