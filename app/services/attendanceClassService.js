const attendanceClassRepository = require('../repositories/attendanceClassRepository');
const enrollmentRepository = require('../repositories/enrollmentRepository');

class AttendanceClassService {
  constructor() {
    this.repository = attendanceClassRepository;
    this.enrollmentRepository = enrollmentRepository;
  }

  async getTodayClasses(lecturerId, dateStr) {
    try {
      if (!lecturerId) throw new Error('Lecturer ID is required');
      
      const classes = await this.repository.getTodayClassesByLecturer(lecturerId, dateStr);
      
      if (!classes || classes.length === 0) {
        return { success: true, total: 0, data: [] };
      }

      const formattedClasses = [];
      classes.forEach(cls => {
        const classJson = cls.toJSON ? cls.toJSON() : cls;
        const scheduleList = classJson.schedule || classJson.schedules || [];
        
        if (Array.isArray(scheduleList)) {
          scheduleList.forEach(schedule => {
            const item = this._formatSingleSchedule(classJson, schedule);
            if (item) {
              formattedClasses.push(item);
            }
          });
        }
      });

      formattedClasses.sort((a, b) => a.start_time.localeCompare(b.start_time));

      return {
        success: true,
        total: formattedClasses.length,
        data: formattedClasses
      };
    } catch (error) {
      console.error('Service Error - getTodayClasses:', error);
      throw new Error(`Service Error: ${error.message}`);
    }
  }

  async getClassAttendanceDetail(classId, scheduleIdParam, sessionNumberParam) {
    try {
      const classInfo = await this.repository.getClassByIdWithSchedules(classId);
      let students = await this.repository.getStudentsByClassWithAttendance(classId);

      const availableDates = this._generateAvailableDates(classInfo);

      let currentScheduleId = scheduleIdParam;
      if (!currentScheduleId && availableDates.length > 0) {
        currentScheduleId = availableDates[0].scheduleId;
      }

      const sessionOptions = this._extractSessionOptions(students);

      let sessionNumber = sessionNumberParam;
      if (sessionNumber === '' || !sessionNumber) {
        sessionNumber = sessionOptions.length > 0 
          ? sessionOptions[sessionOptions.length - 1] 
          : 1;
      }

      if (sessionNumber) {
        students = this._filterStudentsBySession(students, Number(sessionNumber));
      }

      return {
        classInfo,
        students,
        sessionOptions,
        sessionNumber,
        scheduleId: currentScheduleId,
        availableDates
      };
    } catch (error) {
      console.error('Service Error - getClassAttendanceDetail:', error);
      throw error;
    }
  }

  async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, sessionNumber, recordedBy) {
    try {
      if (!classId || !scheduleId) {
        throw new Error('Class ID/Schedule ID required');
      }
      if (!Array.isArray(attendanceUpdates) || attendanceUpdates.length === 0) {
        throw new Error('No updates provided');
      }

      let targetSession = sessionNumber;
      if (!targetSession || targetSession == 'null') {
        const currentMax = await this.repository.getMaxSessionNumber(classId);
        targetSession = currentMax + 1;
      } else {
        targetSession = Number(targetSession);
      }

      await this.repository.bulkUpdateAttendance(
        classId,
        scheduleId,
        attendanceUpdates,
        targetSession,
        recordedBy
      );

      for (const update of attendanceUpdates) {
        await this._updateEnrollmentAttendanceRate(classId, update.student_id);
      }

      return {
        success: true,
        message: 'Updated successfully & Rate recalculated',
        session_number: targetSession
      };
    } catch (error) {
      console.error('Service Error - bulkUpdateAttendance:', error);
      throw error;
    }
  }

  async _updateEnrollmentAttendanceRate(classId, studentId) {
    try {
      const enrollment = await this.enrollmentRepository.findOne({
        class_id: classId,
        student_id: studentId
      });

      if (!enrollment || !enrollment.total_sessions || enrollment.total_sessions === 0) {
        return;
      }

      const attendanceRecords = await this.repository.getAttendanceByStudent(
        classId,
        studentId
      );

      let weightedScore = 0;
      let excusedCount = 0;

      attendanceRecords.forEach(record => {
        const status = record.status;
        if (status === 'present') {
          weightedScore += 1;
        } else if (status === 'excused') {
          weightedScore += 1;
          excusedCount += 1;
        } else if (status === 'late') {
          weightedScore += 0.5;
        }
      });

      let rate = (weightedScore / enrollment.total_sessions) * 100;
      rate = Math.round(rate * 100) / 100;
      if (rate > 100) rate = 100;

      let isPassed = true;
      let note = enrollment.notes || '';

      if (excusedCount > 4) {
        isPassed = false;
        if (!note.includes('[BAN: >4 Excused]')) note += ' [BAN: >4 Excused]';
      } else if (rate < 70) {
        isPassed = false;
        if (!note.includes('[BAN: <70% Rate]')) note += ' [BAN: <70% Rate]';
      } else {
        isPassed = true;
        note = note.replace(' [BAN: >4 Excused]', '').replace(' [BAN: <70% Rate]', '');
      }

      await this.enrollmentRepository.update(enrollment.enrollment_id, {
        attendance_rate: rate,
        attended_sessions: weightedScore,
        is_passed: isPassed,
        notes: note.trim()
      });

    } catch (error) {
      console.error('Service Error - _updateEnrollmentAttendanceRate:', error);
    }
  }

  _generateAvailableDates(classInfo) {
    const dates = [];
    
    const scheduleList = classInfo?.schedule || classInfo?.schedules || [];
    
    if (!Array.isArray(scheduleList) || scheduleList.length === 0) {
      return dates;
    }

    const dayMap = [7, 1, 2, 3, 4, 5, 6];

    scheduleList.forEach(schedule => {
      if (!schedule.is_active && schedule.is_active !== 1) return;

      let current = new Date(schedule.effective_from);
      let end = schedule.effective_to ? new Date(schedule.effective_to) : new Date();

      if (!schedule.effective_to) end.setMonth(end.getMonth() + 3);

      const targetDay = schedule.day_of_week;

      while (current <= end) {
        const jsDay = current.getDay();
        const dbDay = dayMap[jsDay];

        if (dbDay === targetDay) {
          const cancelledDates = this._parseJsonArray(schedule.cancelled_dates);
          const deletedDates = this._parseJsonArray(schedule.deleted_dates);
          
          const isoDate = current.toISOString().split('T')[0];
          
          if (!cancelledDates.includes(isoDate) && !deletedDates.includes(isoDate)) {
            dates.push({
              dateStr: isoDate,
              dateObj: new Date(current),
              scheduleId: schedule.schedule_id,
              dayOfWeek: targetDay,
              startTime: schedule.start_time,
              endTime: schedule.end_time,
              room: schedule.room
            });
          }
        }
        current.setDate(current.getDate() + 1);
      }
    });

    dates.sort((a, b) => a.dateObj - b.dateObj);
    return dates;
  }

  _extractSessionOptions(students) {
    const sessionSet = new Set();
    
    if (Array.isArray(students)) {
      students.forEach(enrollment => {
        const attendanceList = enrollment.attendance_all || enrollment.attendance_records || enrollment.attendance_history || [];
        if (Array.isArray(attendanceList)) {
          attendanceList.forEach(record => {
            if (record && record.session_number !== undefined && record.session_number !== null) {
              const n = Number(record.session_number);
              if (!Number.isNaN(n)) sessionSet.add(n);
            }
          });
        }
      });
    }

    return Array.from(sessionSet).sort((a, b) => a - b);
  }

  _filterStudentsBySession(students, targetSession) {
    return students.map(student => {
      const filteredStudent = { ...student };
      
      const attendanceList = filteredStudent.attendance_all || 
                            filteredStudent.attendance_records || 
                            filteredStudent.attendance_history || [];
      
      if (Array.isArray(attendanceList)) {
        const match = attendanceList.find(
          record => Number(record.session_number) === targetSession
        );
        filteredStudent.attendance_all = match ? [match] : [];
        filteredStudent.attendance_records = match ? [match] : [];
        filteredStudent.attendance_history = match ? [match] : [];
      }
      return filteredStudent;
    });
  }

  _formatSingleSchedule(classData, schedule) {
    try {
      return {
        class_id: classData.class_id,
        class_name: classData.class_name,
        class_code: classData.class_code,
        schedule_id: schedule.schedule_id,
        day_of_week: schedule.day_of_week,
        start_time: schedule.start_time,
        end_time: schedule.end_time,
        room: schedule.room,
        building: schedule.building,
        is_active: schedule.is_active
      };
    } catch (error) {
      return null;
    }
  }

  _parseJsonArray(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string') {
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

module.exports = new AttendanceClassService();