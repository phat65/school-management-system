const StudentClassRepository = require('../repositories/eloquent/studentClassRepository');
const StudentClassServiceInterface = require('./interface/studentClassServiceInterface');

class StudentClassService extends StudentClassServiceInterface{
  constructor() {
    super();
    this.repository = new StudentClassRepository();
  }

  // Get all students in a class
  async getStudentsByClass(classId) {
    try {
      if (!classId) {
        throw new Error('Class ID is required');
      }

      const students = await this.repository.findStudentsByClass(classId);

      if (!students || students.length === 0) {
        return {
          success: true,
          message: 'No students found in this class',
          data: [],
          count: 0
        };
      }

      return {
        success: true,
        message: `Retrieved ${students.length} students`,
        data: students,
        count: students.length
      };
    } catch (error) {
      throw new Error(`Service Error - getStudentsByClass: ${error.message}`);
    }
  }

  //Get students with pagination and filtering
  async getStudentsByClassPaginated(classId, options = {}) {
    try {
      if (!classId) {
        throw new Error('Class ID is required');
      }

      const result = await this.repository.findStudentsByClassPaginated(classId, options);

      return {
        success: true,
        message: 'Retrieved students successfully',
        data: result
      };
    } catch (error) {
      throw new Error(`Service Error - getStudentsByClassPaginated: ${error.message}`);
    }
  }

  /**
   * Get students with attendance information
   */
   async getStudentsByClassWithAttendance(classId) {
    try {
      if (!classId) {
        throw new Error('Class ID is required');
      }

      const students = await this.repository.findStudentsByClassWithAttendance(classId);

      const attendanceSummary = students.map(enrollment => {
        const totalRecords = enrollment.attendance ? enrollment.attendance.length : 0;
        const presentCount = enrollment.attendance
          ? enrollment.attendance.filter(a => a.status === 'present').length
          : 0;
        const absentCount = enrollment.attendance
          ? enrollment.attendance.filter(a => a.status === 'absent').length
          : 0;
        const lateCount = enrollment.attendance
          ? enrollment.attendance.filter(a => a.status === 'late').length
          : 0;

        return {
          enrollment_id: enrollment.enrollment_id,
          student_id: enrollment.student_id,
          student: enrollment.student,
          class: enrollment.class,
          attendance_summary: {
            total_sessions: enrollment.total_sessions || 0,
            attended_sessions: enrollment.attended_sessions || presentCount,
            attendance_rate: enrollment.attendance_rate || 0,
            present_count: presentCount,
            absent_count: absentCount,
            late_count: lateCount,
            total_records: totalRecords
          },
          attendance_records: enrollment.attendance || []
        };
      });

      return {
        success: true,
        message: `Retrieved ${students.length} students with attendance data`,
        data: attendanceSummary,
        count: students.length
      };
    } catch (error) {
      throw new Error(`Service Error - getStudentsByClassWithAttendance: ${error.message}`);
    }
  }

  /**
   * Get students with grades information
   */
  async getStudentsByClassWithGrades(classId) {
    try {
      if (!classId) {
        throw new Error('Class ID is required');
      }

      const students = await this.repository.findStudentsByClassWithGrades(classId);

      const gradesSummary = students.map(enrollment => {
        const componentScores = enrollment.grades
          ? enrollment.grades.map(g => ({
              grade_id: g.grade_id,
              score: g.score,
              graded_at: g.graded_at,
              feedback: g.feedback,
              component: g.grade_component // Changed from g.component to g.grade_component
            }))
          : [];

        return {
          enrollment_id: enrollment.enrollment_id,
          student_id: enrollment.student_id,
          student: enrollment.student,
          class: enrollment.class,
          grades_summary: {
            midterm: enrollment.midterm_grade || 0,
            final: enrollment.final_grade || 0,
            total: enrollment.total_grade || 0,
            letter: enrollment.letter_grade || 'N/A',
            gpa: enrollment.gpa_value || 0,
            passed: enrollment.is_passed || false,
            component_count: componentScores.length
          },
          grade_components: componentScores
        };
      });

      return {
        success: true,
        message: `Retrieved ${students.length} students with grades data`,
        data: gradesSummary,
        count: students.length
      };
    } catch (error) {
      throw new Error(`Service Error - getStudentsByClassWithGrades: ${error.message}`);
    }
  }

  /**
   * Get students with complete summary
   */
  async getStudentsByClassWithSummary(classId) {
    try {
      if (!classId) {
        throw new Error('Class ID is required');
      }

      const students = await this.repository.findStudentsByClassWithSummary(classId);

      return {
        success: true,
        message: `Retrieved ${students.length} students with complete summary`,
        data: students,
        count: students.length
      };
    } catch (error) {
      throw new Error(`Service Error - getStudentsByClassWithSummary: ${error.message}`);
    }
  }
}

module.exports = StudentClassService;