const { Op } = require('sequelize');
const { Classes, Courses, Users, Schedules, Enrollment, Students, Attendance, ClassLecturers, Lecturers, sequelize } = require('../models');

class AttendanceClassRepository {

  async getTodayClassesByLecturer(lecturerId, targetDateStr) {
    try {
      let dateObj;
      if (targetDateStr) {
        const [year, month, day] = targetDateStr.split('-').map(Number);
        dateObj = new Date(year, month - 1, day);
      } else {
        const now = new Date();
        const vnTimeStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
        const [year, month, day] = vnTimeStr.split('-').map(Number);
        dateObj = new Date(year, month - 1, day);
      }
      
      const targetISO = targetDateStr || dateObj.toLocaleDateString('en-CA');
      const dayMap = [7, 1, 2, 3, 4, 5, 6];
      const currentDayOfWeek = dayMap[dateObj.getDay()];

      const classes = await Classes.findAll({
        where: {
          class_status: { 
            [Op.in]: ['open', 'in_progress', 'completed'] 
          }
        },
        include: [
          {
            model: ClassLecturers,
            as: 'class_lecturer',
            where: {
              lecturer_id: lecturerId,
              is_active: true
            },
            required: true,
            attributes: ['class_lecturer_id', 'is_primary']
          },
          {
            model: Courses,
            as: 'course',
            attributes: ['course_id', 'course_code', 'course_name', 'credits']
          },
          {
            model: Schedules,
            as: 'schedule',
            where: {
              is_active: true,
              day_of_week: currentDayOfWeek,
              [Op.and]: [
                sequelize.where(
                  sequelize.fn('DATE', sequelize.col('schedule.effective_from')),
                  { [Op.lte]: targetISO }
                ),
                {
                  [Op.or]: [
                    { effective_to: { [Op.is]: null } },
                    sequelize.where(
                      sequelize.fn('DATE', sequelize.col('schedule.effective_to')),
                      { [Op.gte]: targetISO }
                    )
                  ]
                }
              ]
            },
            required: true,
            attributes: [
              'schedule_id', 'day_of_week', 'start_time', 'end_time',
              'room', 'building', 'is_active', 'effective_from', 'effective_to',
              'cancelled_dates', 'deleted_dates', 'lecturer_id'
            ]
          }
        ],
        order: [
          [{ model: Schedules, as: 'schedule' }, 'start_time', 'ASC']
        ]
      });

      const validClasses = classes.filter(cls => {
        const scheduleList = cls.schedule || [];
        
        if (!scheduleList || scheduleList.length === 0) {
          return false;
        }
        
        const schedule = scheduleList[0];
        const cancelledArr = this._parseJsonArray(schedule.cancelled_dates);
        const deletedArr = this._parseJsonArray(schedule.deleted_dates);

        const isDateExcluded = (dateList) => {
          return dateList.some(d => {
            if (!d) return false;
            try {
              let dateStr;
              if (d instanceof Date) {
                dateStr = d.toISOString().split('T')[0];
              } else if (typeof d === 'string') {
                dateStr = d.split('T')[0];
              } else {
                return false;
              }
              return dateStr === targetISO;
            } catch (e) {
              return false;
            }
          });
        };

        if (isDateExcluded(cancelledArr)) {
          return false;
        }
        
        if (isDateExcluded(deletedArr)) {
          return false;
        }

        return true;
      });

      return validClasses;

    } catch (error) {
      console.error('Repository Error - getTodayClassesByLecturer:', error);
      throw new Error(`Repository Error - getTodayClassesByLecturer: ${error.message}`);
    }
  }

  async getClassByIdWithSchedules(classId) {
    try {
      const cls = await Classes.findOne({
        where: { class_id: classId },
        include: [
          {
            model: Schedules,
            as: 'schedule',
            where: { is_active: true },
            required: false,
            attributes: [
              'schedule_id', 'day_of_week', 'start_time', 'end_time', 
              'room', 'building', 'schedule_type', 'is_active', 
              'effective_from', 'effective_to', 'cancelled_dates', 
              'deleted_dates', 'lecturer_id'
            ]
          },
          {
            model: ClassLecturers,
            as: 'class_lecturer',
            where: { is_active: true },
            required: false,
            include: [
              {
                model: Lecturers,
                as: 'lecturer',
                include: [
                  {
                    model: Users,
                    as: 'user',
                    attributes: ['user_id', 'full_name', 'email']
                  }
                ]
              }
            ]
          }
        ],
        attributes: [
          'class_id', 'class_code', 'class_name', 'course_id', 
          'semester_id', 'start_date', 'end_date',
          'class_type', 'class_status'
        ]
      });

      return cls; 
    } catch (error) {
      throw new Error(`Repository Error - getClassByIdWithSchedules: ${error.message}`);
    }
  }

  async getStudentsByClassWithAttendance(classId) {
    try {
      const enrollments = await Enrollment.findAll({
        where: {
          class_id: classId,
          enrollment_status: { [Op.in]: ['enrolled', 'completed'] }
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
                attributes: ['user_id', 'first_name', 'last_name', 'full_name', 'email', 'avatar_url'],
                required: false
              }
            ]
          }
        ],
        attributes: ['enrollment_id', 'student_id', 'class_id', 'total_sessions', 'attended_sessions', 'attendance_rate'],
        order: [
          [{ model: Students, as: 'student' }, 'student_code', 'ASC']
        ]
      });

      if (!enrollments.length) return [];

      const studentIds = enrollments.map(e => e.student_id);

      const attendanceRecords = await Attendance.findAll({
        where: {
          class_id: classId,
          student_id: { [Op.in]: studentIds }
        },
        attributes: [
          'attendance_id', 'student_id', 'attendance_date', 
          'session_number', 'schedule_id', 'status', 
          'check_in_time', 'notes'
        ],
        order: [['attendance_date', 'DESC']]
      });

      const result = enrollments.map(enrollment => {
        const enrollmentData = enrollment.toJSON();
        
        if(enrollmentData.student?.user) {
          enrollmentData.student_name = enrollmentData.student.user.full_name || 
            `${enrollmentData.student.user.last_name} ${enrollmentData.student.user.first_name}`;
          enrollmentData.avatar = enrollmentData.student.user.avatar_url;
        }

        const studentAttendance = attendanceRecords.filter(
          att => att.student_id === enrollment.student_id
        );

        return {
          ...enrollmentData,
          attendance_all: studentAttendance,
          attendance_records: studentAttendance,
          attendance_history: studentAttendance
        };
      });

      return result;
    } catch (error) {
      throw new Error(`Repository Error - getStudentsByClassWithAttendance: ${error.message}`);
    }
  }

  async getAttendanceByStudent(classId, studentId) {
    try {
      return await Attendance.findAll({
        where: {
          class_id: classId,
          student_id: studentId
        },
        attributes: ['attendance_id', 'status', 'session_number', 'attendance_date', 'notes'],
        order: [['session_number', 'ASC']]
      });
    } catch (error) {
      throw new Error(`Repository Error - getAttendanceByStudent: ${error.message}`);
    }
  }

  async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, sessionNumber, recordedBy) {
    const transaction = await sequelize.transaction();
    try {
      const today = new Date();
      
      await Promise.all(attendanceUpdates.map(async (update) => {
        const whereClause = {
          class_id: classId,
          student_id: update.student_id,
          session_number: Number(sessionNumber)
        };

        const existingRecord = await Attendance.findOne({
          where: whereClause,
          transaction
        });

        const dataToSave = {
          status: update.status,
          notes: update.notes || null,
          check_in_time: (update.status === 'present') ? (existingRecord?.check_in_time || new Date()) : null,
          recorded_by: recordedBy
        };

        if (existingRecord) {
          await existingRecord.update(dataToSave, { transaction });
        } else {
          const createData = {
            class_id: classId,
            student_id: update.student_id,
            session_number: Number(sessionNumber),
            schedule_id: Number(scheduleId),
            attendance_date: today,
            status: update.status,
            notes: update.notes || null,
            check_in_time: (update.status === 'present') ? new Date() : null,
            recorded_by: recordedBy
          };
          
          await Attendance.create(createData, { transaction });
        }
      }));

      await transaction.commit();
      return true;
    } catch (error) {
      console.error('bulkUpdateAttendance error:', error);
      await transaction.rollback();
      throw new Error(`Repository Error - bulkUpdateAttendance: ${error.message}`);
    }
  }

  async getMaxSessionNumber(classId) {
    try {
      const maxSession = await Attendance.max('session_number', {
        where: { class_id: classId }
      });
      return (maxSession && !isNaN(maxSession)) ? Number(maxSession) : 0;
    } catch (error) {
      return 0; 
    }
  }

  _parseJsonArray(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        return [];
      }
    }
    return [];
  }
}

module.exports = new AttendanceClassRepository();