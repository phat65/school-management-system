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
      // Day mapping: JS getDay() returns 0=Sun,1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat
      // DB stores: 1=Mon,2=Tue,3=Wed,4=Thu,5=Fri,6=Sat,7=Sun
      const jsDay = dateObj.getDay();
      const currentDayOfWeek = jsDay === 0 ? 7 : jsDay;

      const classes = await Classes.findAll({
        where: {
          class_status: { 
            [Op.in]: ['planning', 'open', 'in_progress', 'completed'] 
          }
        },
        include: [
          {
            model: Courses,
            as: 'course',
            attributes: ['course_id', 'course_code', 'course_name', 'credits']
          },
          {
            model: Schedules,
            as: 'schedule',
            where: {
              lecturer_id: lecturerId,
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

        if (isDateExcluded(cancelledArr) || isDateExcluded(deletedArr)) {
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

  async getStudentsByClassWithAttendance(classId, scheduleId, attendanceDate) {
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

      // Only get attendance for this specific date and schedule
      const attendanceWhere = {
        class_id: classId,
        student_id: { [Op.in]: studentIds }
      };
      
      if (scheduleId) {
        attendanceWhere.schedule_id = scheduleId;
      }
      
      if (attendanceDate) {
        attendanceWhere.attendance_date = attendanceDate;
      }

      const attendanceRecords = await Attendance.findAll({
        where: attendanceWhere,
        attributes: [
          'attendance_id', 'student_id', 'attendance_date', 
          'session_number', 'schedule_id', 'status', 
          'check_in_time', 'notes'
        ]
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

        // Get current attendance status for this date
        const currentAttendance = studentAttendance[0] || null;

        return {
          ...enrollmentData,
          current_status: currentAttendance ? currentAttendance.status : 'present',
          current_notes: currentAttendance ? (currentAttendance.notes || '') : '',
          current_check_in_time: currentAttendance ? currentAttendance.check_in_time : null,
          attendance_id: currentAttendance ? currentAttendance.attendance_id : null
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

  async bulkUpdateAttendance(classId, scheduleId, attendanceDate, attendanceUpdates, sessionNumber, recordedBy) {
    const transaction = await sequelize.transaction();
    try {
      // Ensure we're working with the specific date for this session
      const targetDate = attendanceDate || new Date().toISOString().split('T')[0];
      
      await Promise.all(attendanceUpdates.map(async (update) => {
        const whereClause = {
          class_id: classId,
          student_id: update.student_id,
          schedule_id: Number(scheduleId),
          attendance_date: targetDate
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
            attendance_date: targetDate,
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

  async getOrCreateAttendanceSession(classId, scheduleId, attendanceDate) {
    try {
      // Find existing session for this specific date and schedule
      const existing = await Attendance.findOne({
        where: {
          class_id: classId,
          schedule_id: scheduleId,
          attendance_date: attendanceDate
        },
        attributes: ['session_number'],
        order: [['session_number', 'DESC']]
      });

      if (existing) {
        return existing.session_number;
      }

      // Create new session number
      const maxSession = await this.getMaxSessionNumber(classId);
      return maxSession + 1;
    } catch (error) {
      console.error('Error getOrCreateAttendanceSession:', error);
      throw error;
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