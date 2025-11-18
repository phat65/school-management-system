const studentClassInterface = require('../interface/studentClassInterface');
const { Enrollment, Students, Classes, Users, Attendance, Grades, GradeComponents, Majors } = require('../../models');
const { Op } = require('sequelize'); //operators using symbol to query data

class StudentClassRepository extends studentClassInterface {
  // Find all students enrolled in a specific class
  async findStudentsByClass(classId, options = {}) {
    try {
      const { includeDeleted = false } = options; //Not include the data has been deleted
      
      const enrollments = await Enrollment.findAll({
        where: {
          class_id: classId,  //Indexes: idx_enrollment_class_status
          enrollment_status: {
            [Op.in]: ['enrolled', 'completed']
          }
        },
        include: [
          {
            model: Students,
            as: 'student',
            attributes: ['user_id', 'student_code', 'major_id', 'admission_year', 'gpa'],
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['user_id', 'username', 'first_name', 'last_name', 'email', 'phone', 'gender'],
                where: includeDeleted ? {} : { is_deleted: false }
              },
              {
                model: Majors,
                as: 'major',
                attributes: ['major_id', 'major_code', 'major_name'],
                required: false
              }
            ]
          },
          {
            model: Classes,
            as: 'class',
            attributes: ['class_id', 'class_code', 'class_name', 'course_id']
          }
        ],
        attributes: [
          'enrollment_id',
          'student_id',
          'class_id',
          'enrollment_status',
          'enrollment_type',
          'enrollment_date',
          'total_grade',
          'letter_grade',
          'is_passed'
        ],
        subQuery: false
      });
      
      return enrollments;
    } catch (error) {
      throw new Error(`Repository Error - findStudentsByClass: ${error.message}`);
    }
  }

  //Find students with pagination and sorting
  async findStudentsByClassPaginated(classId, options = {}) {
    try {
      const {
        limit = 10,
        offset = 0,
        sortBy = 'last_name',
        sortOrder = 'ASC',
        search = null
      } = options;

      let whereClause = {
        class_id: classId,  //indexes: idx_enrollement_class_status
        enrollment_status: {
          [Op.in]: ['enrolled', 'completed']
        }
      };

      let userWhereClause = { is_deleted: false };
      if (search) {
        userWhereClause[Op.or] = [
          { first_name: { [Op.like]: `%${search}%` } },
          { last_name: { [Op.like]: `%${search}%` } },
          { email: { [Op.like]: `%${search}%` } }
        ];
      }

      const { count, rows } = await Enrollment.findAndCountAll({
        where: whereClause,
        include: [
          {
            model: Students,
            as: 'student',
            attributes: ['user_id', 'student_code', 'major_id', 'admission_year', 'gpa'],
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['user_id', 'username', 'first_name', 'last_name', 'email', 'phone', 'gender', 'date_of_birth'],
                where: userWhereClause
              },
              {
                model: Majors,
                as: 'major',
                attributes: ['major_id', 'major_code', 'major_name'],
                required: false
              }
            ]
          }
        ],
        attributes: [
          'enrollment_id',
          'student_id',
          'enrollment_status',
          'enrollment_date',
          'total_grade',
          'letter_grade'
        ],
        limit,
        offset,
        order: [[{ model: Students, as: 'student' }, { model: Users, as: 'user' }, sortBy, sortOrder.toUpperCase()]],
        subQuery: false,
        distinct: true
      });

      return {
        total: count,
        page: Math.floor(offset / limit) + 1,
        pageSize: limit,
        totalPages: Math.ceil(count / limit),
        data: rows
      };
    } catch (error) {
      throw new Error(`Repository Error - findStudentsByClassPaginated: ${error.message}`);
    }
  }

  // Find students with attendance data
  async findStudentsByClassWithAttendance(classId) {
    try {
      const enrollments = await Enrollment.findAll({
        where: {
          class_id: classId,  // indexes: idx_enrollment_class_status
          enrollment_status: {
            [Op.in]: ['enrolled', 'completed']
          }
        },
        include: [
          {
            model: Students,
            as: 'student',
            attributes: ['user_id', 'student_code'],
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['user_id', 'first_name', 'last_name', 'email'],
                where: { is_deleted: false }
              }
            ]
          },
          {
            model: Classes,
            as: 'class',
            attributes: ['class_id', 'class_code', 'class_name']
          }
        ],
        attributes: [
          'enrollment_id',
          'student_id',
          'class_id',
          'total_sessions',
          'attended_sessions',
          'attendance_rate'
        ]
      });

      const studentIds = enrollments.map(e => e.student_id);
      
      const attendanceRecords = await Attendance.findAll({
        where: {
          class_id: classId,  // indexes: idx_attendance_class_date_status
          student_id: {
            [Op.in]: studentIds
          }
        },
        attributes: ['attendance_id', 'student_id', 'attendance_date', 'status', 'check_in_time'],
        order: [['attendance_date', 'DESC']]
      });

      const result = enrollments.map(enrollment => {
        const enrollmentData = enrollment.toJSON();
        const studentAttendance = attendanceRecords.filter(
          att => att.student_id === enrollment.student_id
        );

        return {
          ...enrollmentData,
          attendance: studentAttendance
        };
      });

      return result;
    } catch (error) {
      throw new Error(`Repository Error - findStudentsByClassWithAttendance: ${error.message}`);
    }
  }

  // Find students with grades data
  async findStudentsByClassWithGrades(classId) {
    try {
      const enrollments = await Enrollment.findAll({
        where: {
          class_id: classId,  // indexes: idx_enrollment_class_status
          enrollment_status: {
            [Op.in]: ['enrolled', 'completed']
          }
        },
        include: [
          {
            model: Students,
            as: 'student',
            attributes: ['user_id', 'student_code'],
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['user_id', 'first_name', 'last_name', 'email'],
                where: { is_deleted: false }
              }
            ]
          },
          {
            model: Classes,
            as: 'class',
            attributes: ['class_id', 'class_code', 'class_name']
          }
        ],
        attributes: [
          'enrollment_id',
          'student_id',
          'class_id',
          'midterm_grade',
          'final_grade',
          'total_grade',
          'letter_grade',
          'gpa_value',
          'is_passed'
        ]
      });

      const enrollmentIds = enrollments.map(e => e.enrollment_id);
      
      const grades = await Grades.findAll({
        where: {
          enrollment_id: {        // indexes idx_grades_enrollment
            [Op.in]: enrollmentIds
          }
        },
        include: [
          {
            model: GradeComponents,
            as: 'grade_component',
            attributes: ['component_id', 'component_name', 'component_type', 'weight', 'max_score']
          }
        ],
        attributes: ['grade_id', 'enrollment_id', 'component_id', 'score', 'graded_at', 'feedback'],
        order: [['graded_at', 'DESC']]
      });

      const result = enrollments.map(enrollment => {
        const enrollmentData = enrollment.toJSON();
        
        const enrollmentGrades = grades.filter(
          grade => grade.enrollment_id === enrollment.enrollment_id
        );

        return {
          ...enrollmentData,
          grades: enrollmentGrades
        };
      });

      return result;
    } catch (error) {
      throw new Error(`Repository Error - findStudentsByClassWithGrades: ${error.message}`);
    }
  }

  // Find students with complete enrollment summary
  async findStudentsByClassWithSummary(classId) {
    try {
      const enrollments = await Enrollment.findAll({
        where: {
          class_id: classId,    // indexes: idx_enrollment_class_status
          enrollment_status: {
            [Op.in]: ['enrolled', 'completed']
          }
        },
        include: [
          {
            model: Students,
            as: 'student',
            attributes: ['user_id', 'student_code', 'major_id', 'gpa'],
            include: [
              {
                model: Users,
                as: 'user',
                attributes: ['user_id', 'first_name', 'last_name', 'email'],
                where: { is_deleted: false }
              }
            ]
          },
          {
            model: Classes,
            as: 'class',
            attributes: ['class_id', 'class_code', 'class_name']
          }
        ],
        attributes: [
          'enrollment_id',
          'student_id',
          'enrollment_status',
          'enrollment_date',
          'total_sessions',
          'attended_sessions',
          'attendance_rate',
          'midterm_grade',
          'final_grade',
          'total_grade',
          'letter_grade',
          'is_passed'
        ],
        order: [['created_at', 'ASC']],
        subQuery: false
      });

      return enrollments;
    } catch (error) {
      throw new Error(`Repository Error - findStudentsByClassWithSummary: ${error.message}`);
    }
  }
}

module.exports = StudentClassRepository;