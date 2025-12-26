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

  async getClassByIdWithSchedules(classId) {
    return await this.repository.getClassByIdWithSchedules(classId);
  }

  async getClassAttendanceDetail(classId, scheduleId, attendanceDate, lecturerId) {
    try {
      const classInfo = await this.repository.getClassByIdWithSchedules(classId);
      
      // Validate that this lecturer is assigned to this schedule
      const targetSchedule = (classInfo?.schedule || []).find(s => s.schedule_id == scheduleId);
      if (!targetSchedule) {
        throw new Error('Schedule not found');
      }
      
      if (targetSchedule.lecturer_id != lecturerId) {
        throw new Error('Access denied: You are not assigned to this schedule');
      }

      // Use current date if not provided
      const targetDate = attendanceDate || new Date().toISOString().split('T')[0];
      
      // Get or create session for this specific date
      const sessionNumber = await this.repository.getOrCreateAttendanceSession(
        classId,
        scheduleId,
        targetDate
      );

      // Get students with only attendance for this specific date
      let students = await this.repository.getStudentsByClassWithAttendance(classId, scheduleId, targetDate);

      return {
        classInfo,
        students,
        sessionNumber,
        scheduleId,
        attendanceDate: targetDate
      };
    } catch (error) {
      console.error('Service Error - getClassAttendanceDetail:', error);
      throw error;
    }
  }

  async bulkUpdateAttendance(classId, scheduleId, attendanceDate, attendanceUpdates, sessionNumber, recordedBy) {
    try {
      if (!classId || !scheduleId) {
        throw new Error('Class ID/Schedule ID required');
      }
      if (!Array.isArray(attendanceUpdates) || attendanceUpdates.length === 0) {
        throw new Error('No updates provided');
      }

      const targetDate = attendanceDate || new Date().toISOString().split('T')[0];

      // Get or create session number for this specific date and schedule
      let targetSession = await this.repository.getOrCreateAttendanceSession(
        classId,
        scheduleId,
        targetDate
      );

      await this.repository.bulkUpdateAttendance(
        classId,
        scheduleId,
        targetDate,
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

      if (!enrollment) {
        return;
      }

      // If total_sessions is 0, reset everything to 0
      if (!enrollment.total_sessions || enrollment.total_sessions === 0) {
        let note = enrollment.notes || '';
        note = note.replace(/\s*\[BAN:\s*>4\s*Excused\]/gi, '').replace(/\s*\[BAN:\s*<70%\s*Rate\]/gi, '').trim();
        
        await this.enrollmentRepository.update(enrollment.enrollment_id, {
          attendance_rate: 0,
          attendance_grade: 0,
          attended_sessions: 0,
          is_passed: true,
          notes: note
        });
        return;
      }

      const attendanceRecords = await this.repository.getAttendanceByStudent(
        classId,
        studentId
      );

      // If no attendance records exist, set everything to 0
      if (!attendanceRecords || attendanceRecords.length === 0) {
        let note = enrollment.notes || '';
        note = note.replace(/\s*\[BAN:\s*>4\s*Excused\]/gi, '').replace(/\s*\[BAN:\s*<70%\s*Rate\]/gi, '').trim();
        
        await this.enrollmentRepository.update(enrollment.enrollment_id, {
          attendance_rate: 0,
          attendance_grade: 0,
          attended_sessions: 0,
          is_passed: true,
          notes: note
        });
        return;
      }

      // Group by attendance_date + session_number to avoid duplicate counting
      // (multiple schedules on same day should count as 1 session)
      const sessionMap = new Map();
      let excusedCount = 0;

      attendanceRecords.forEach(record => {
        const key = `${record.attendance_date}_${record.session_number}`;
        
        // Keep the "best" status for each unique session (date + session_number)
        if (!sessionMap.has(key)) {
          sessionMap.set(key, record);
          if (record.status === 'excused') excusedCount++;
        } else {
          const existing = sessionMap.get(key);
          // Priority: present > late > excused > absent
          const priority = { present: 4, late: 3, excused: 2, absent: 1 };
          const existingPriority = priority[existing.status] || 0;
          const newPriority = priority[record.status] || 0;
          
          if (newPriority > existingPriority) {
            if (existing.status === 'excused') excusedCount--;
            if (record.status === 'excused') excusedCount++;
            sessionMap.set(key, record);
          }
        }
      });

      // Calculate weighted score from unique sessions
      let weightedScore = 0;
      sessionMap.forEach(record => {
        const status = record.status;
        if (status === 'present') {
          weightedScore += 1;
        } else if (status === 'excused') {
          weightedScore += 1;
        } else if (status === 'late') {
          weightedScore += 0.5;
        }
      });

      let rate = (weightedScore / enrollment.total_sessions) * 100;
      rate = Math.round(rate * 100) / 100;
      if (rate > 100) rate = 100;

      // Calculate attendance_grade on 20-point scale
      const attendanceGrade = (rate / 100) * 20;

      // Calculate actual attended sessions count
      const actualSessionsHeld = sessionMap.size;
      const semesterProgress = (actualSessionsHeld / enrollment.total_sessions) * 100;

      // Clean up notes first - remove all existing ban markers
      let note = enrollment.notes || '';
      note = note.replace(/\s*\[BAN:\s*>4\s*Excused\]/gi, '').replace(/\s*\[BAN:\s*<70%\s*Rate\]/gi, '').trim();

      let isPassed = true;

      // Only apply BAN rules if:
      // 1. At least 50% of total sessions have been held, OR
      // 2. At least 5 sessions have been held (whichever comes first)
      const shouldApplyBanRules = actualSessionsHeld >= 5 || semesterProgress >= 50;

      if (shouldApplyBanRules) {
        // Check excused count condition and add note if needed
        if (excusedCount > 4) {
          isPassed = false;
          note = note ? `${note} [BAN: >4 Excused]` : '[BAN: >4 Excused]';
        }

        // Check attendance rate condition and add note if needed
        if (rate < 70) {
          isPassed = false;
          note = note ? `${note} [BAN: <70% Rate]` : '[BAN: <70% Rate]';
        }
      }

      await this.enrollmentRepository.update(enrollment.enrollment_id, {
        attendance_rate: rate,
        attendance_grade: attendanceGrade,
        attended_sessions: weightedScore,
        is_passed: isPassed,
        notes: note.trim()
      });

    } catch (error) {
      console.error('Service Error - _updateEnrollmentAttendanceRate:', error);
    }
  }

  // Recalculate all attendance rates for a class
  async recalculateClassAttendanceRates(classId) {
    try {
      const { Enrollment } = require('../models');
      
      const enrollments = await Enrollment.findAll({
        where: { class_id: classId },
        attributes: ['student_id']
      });

      console.log(`[Recalculate] Found ${enrollments.length} enrollments for class ${classId}`);
      
      for (const enrollment of enrollments) {
        await this._updateEnrollmentAttendanceRate(classId, enrollment.student_id);
      }

      console.log(`[Recalculate] Completed recalculation for class ${classId}`);
      
      return {
        success: true,
        message: `Recalculated attendance rates for ${enrollments.length} students`,
        count: enrollments.length
      };
    } catch (error) {
      console.error('Service Error - recalculateClassAttendanceRates:', error);
      throw error;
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