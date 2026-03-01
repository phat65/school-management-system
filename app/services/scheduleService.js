'use strict';

const ScheduleRepository = require('../repositories/scheduleRepository');
const scheduleEmailService = require('./scheduleEmailService');
const db = require('../models');
const { Op } = require('sequelize');

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

class ScheduleService {
  constructor() {
    this.repository = ScheduleRepository;
    this.emailService = scheduleEmailService;
  }

  /**
   * Get all schedules with filters
   */
  async getSchedules(filters = {}) {
    try {
      const { month, year, classCode, classId, courseCode, semesterId, includeInactive, studentId, lecturerId, scheduleLecturerId, departmentId } = filters;

      const scheduleWhere = {};
      const classWhere = {};
      const courseWhere = {};

      // Include inactive filter
      if (includeInactive !== 'true') {
        scheduleWhere.is_active = true;
      }

      // Filter by schedule.lecturer_id (who teaches this specific schedule)
      if (scheduleLecturerId) {
        scheduleWhere.lecturer_id = scheduleLecturerId;
      }

      // Month/Year filter
      if (month && year) {
        const numericMonth = Number(month);
        const numericYear = Number(year);
        const targetLecturerId = scheduleLecturerId || lecturerId;

        if (
          !Number.isInteger(numericMonth) ||
          !Number.isInteger(numericYear) ||
          numericMonth < 1 ||
          numericMonth > 12 ||
          numericYear < 1900
        ) {
          throw new ValidationError('Invalid month or year');
        }

        const schedules = await this.repository.findByMonthYear(numericMonth, numericYear, { 
          includeInactive: includeInactive === 'true',
          studentId: studentId,
          lecturerId: null,
          scheduleLecturerId: scheduleLecturerId,
          departmentId: departmentId
        });

        // Apply additional filters
        let filtered = schedules;

        if (targetLecturerId) {
            filtered = filtered.filter(s => {
                const formatted = this._formatScheduleRecord(s);
                return String(formatted.lecturer_id) === String(targetLecturerId);
            });
        }

        if (classCode) {
          filtered = filtered.filter(s => s.class?.class_code === classCode);
        }

        if (courseCode) {
          filtered = filtered.filter(s => s.class?.course?.course_code === courseCode);
        }

        if (classId && Number.isInteger(Number(classId))) {
          filtered = filtered.filter(s => s.class_id === Number(classId));
        }

        if (semesterId && Number.isInteger(Number(semesterId))) {
          filtered = filtered.filter(s => s.class?.semester_id === Number(semesterId));
        }

        return {
          success: true,
          message: 'Retrieved schedules successfully',
          data: filtered.map(s => this._formatScheduleRecord(s)),
          meta: {
            count: filtered.length,
            month: numericMonth,
            year: numericYear,
          }
        };
      }

      // Without month/year, use standard filters
      if (classCode) {
        classWhere.class_code = classCode;
      }

      if (courseCode) {
        courseWhere.course_code = courseCode;
      }

      if (classId && Number.isInteger(Number(classId))) {
        classWhere.class_id = Number(classId);
      }

      if (semesterId && Number.isInteger(Number(semesterId))) {
        classWhere.semester_id = Number(semesterId);
      }

      const schedules = await this.repository.findAll({
        scheduleWhere,
        classWhere,
        courseWhere,
        studentId,
        lecturerId,
        scheduleLecturerId,
        departmentId
      });

      return {
        success: true,
        message: 'Retrieved schedules successfully',
        data: schedules.map(s => this._formatScheduleRecord(s)),
        meta: {
          count: schedules.length,
        }
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new Error(`Service Error - getSchedules: ${error.message}`);
    }
  }

  /**
   * Get schedule by ID
   */
  async getScheduleById(scheduleId) {
    try {
      if (!Number.isInteger(Number(scheduleId))) {
        throw new ValidationError('Invalid schedule ID');
      }

      const schedule = await this.repository.findById(Number(scheduleId));
      
      if (!schedule) {
        return {
          success: false,
          message: 'Schedule not found',
          data: null
        };
      }

      return {
        success: true,
        message: 'Retrieved schedule successfully',
        data: this._formatScheduleRecord(schedule)
      };
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new Error(`Service Error - getScheduleById: ${error.message}`);
    }
  }

  /**
   * Get class options for dropdown
   */
  async getClassOptions(filters = {}) {
    try {
      const classes = await this.repository.getAllClassesSimple(filters);
      return {
        success: true,
        data: classes
      };
    } catch (error) {
       throw new Error(`Service Error - getClassOptions: ${error.message}`);
    }
  }
  async _validateConflict(payload, excludeScheduleId = null) {
    if (payload.is_active === false) return;

    // Check room conflict
    const roomConflict = await this.repository.findConflict({
      room: payload.room,
      building: payload.building,
      day_of_week: payload.day_of_week,
      start_time: payload.start_time,
      end_time: payload.end_time,
      effective_from: payload.effective_from,
      effective_to: payload.effective_to,
      excludeScheduleId: excludeScheduleId
    });

    if (roomConflict) {
      if (payload.is_single_day && payload.single_date) {
        let cancelledDates = this._parseJsonArray(roomConflict.cancelled_dates);
        let deletedDates = this._parseJsonArray(roomConflict.deleted_dates);

        if (cancelledDates.includes(payload.single_date) || 
            deletedDates.includes(payload.single_date)) {
          // Date is cancelled/deleted, so no conflict
        } else {
          const conflictingClass = roomConflict.class ? roomConflict.class.class_code : 'another class';
          throw new ValidationError(
            `Conflict room! Room ${payload.room} (${payload.building}) has been released ${conflictingClass} in this time`
          );
        }
      } else {
        const conflictingClass = roomConflict.class ? roomConflict.class.class_code : 'another class';
        throw new ValidationError(
          `Conflict room! Room ${payload.room} (${payload.building}) has been released ${conflictingClass} in this time`
        );
      }
    }

    // Check lecturer conflict (if lecturer_id is provided)
    if (payload.lecturer_id) {
      const lecturerConflict = await this.repository.findLecturerConflict({
        lecturer_id: payload.lecturer_id,
        day_of_week: payload.day_of_week,
        start_time: payload.start_time,
        end_time: payload.end_time,
        effective_from: payload.effective_from,
        effective_to: payload.effective_to,
        excludeScheduleId: excludeScheduleId
      });

      if (lecturerConflict) {
        const lecturerName = lecturerConflict.schedule_lecturer?.user?.full_name || 'Giảng viên';
        const conflictingClass = lecturerConflict.class ? lecturerConflict.class.class_code : 'lớp khác';
        throw new ValidationError(
          `Conflict lecturer! ${lecturerName} has been released ${conflictingClass} in this time`
        );
      }
    }

    // Check class conflict - class cannot have 2 schedules at the same time
    const classConflict = await this.repository.findClassConflict({
      class_id: payload.class_id,
      day_of_week: payload.day_of_week,
      start_time: payload.start_time,
      end_time: payload.end_time,
      effective_from: payload.effective_from,
      effective_to: payload.effective_to,
      excludeScheduleId: excludeScheduleId
    });

    if (classConflict) {
      const existingRoom = classConflict.room;
      const existingBuilding = classConflict.building;
      throw new ValidationError(
        `Conflict class! Class ${payload.class_id} already has a schedule in this time slot at room ${existingRoom} (${existingBuilding})`
      );
    }
  }

  /**
   * Create new schedule
   */
  async createSchedule(scheduleData) {
    try {
      const payload = this._buildSchedulePayload(scheduleData);
      await this._validateClassExists(payload.class_id);
  
      await this._validateConflict(payload);
      const created = await this.repository.create(payload);
      
      if (created.class_id) {
          await this._syncClassSessions(created.class_id);
      }
      
      return await this.getScheduleById(created.schedule_id);
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new Error(`Service Error - createSchedule: ${error.message}`);
    }
  }

  async _validateClassExists(classId) {
    const classExists = await db.Classes.findByPk(classId);
    if (!classExists) {
      throw new ValidationError('Class not found');
    }
    return classExists;
  }

  /**
   * Update schedule
   */
  async updateSchedule(scheduleId, scheduleData) {
    try {
      if (!Number.isInteger(Number(scheduleId))) {
        throw new ValidationError('Invalid schedule ID');
      }

      const exists = await this.repository.exists(Number(scheduleId));
      if (!exists) {
        return {
          success: false,
          message: 'Schedule not found',
          data: null
        };
      }

      const payload = this._buildSchedulePayload(scheduleData);
      await this._validateConflict(payload, Number(scheduleId));
      await this.repository.update(Number(scheduleId), payload);

      return await this.getScheduleById(Number(scheduleId));
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new Error(`Service Error - updateSchedule: ${error.message}`);
    }
  }

  /**
   * Delete schedule
   */
  async deleteSchedule(scheduleId) {
    try {
      if (!Number.isInteger(Number(scheduleId))) {
        throw new ValidationError('Invalid schedule ID');
      }

      // [IMPORTANT] Get schedule info before deleting to identify the class
      const schedule = await this.repository.findById(Number(scheduleId));
      if (!schedule) {
        return { success: false, message: 'Schedule not found' };
      }
      const classId = schedule.class_id; // save class id

      // deletion
      await this.repository.delete(Number(scheduleId));
      
      console.log(`[deleteSchedule] Deleted schedule ${scheduleId} from class ${classId}`);
      
      // call Enrollment sync func
      if (classId) {
          console.log(`[deleteSchedule] Syncing total_sessions for class ${classId}`);
          await this._syncClassSessions(classId);
          
          // Recalculate attendance rates for all students in this class
          // This will update attended_sessions and attendance_rate after schedule deletion
          console.log(`[deleteSchedule] Recalculating attendance for class ${classId}`);
          const attendanceService = require('./attendanceClassService');
          await attendanceService.recalculateClassAttendanceRates(classId);
          console.log(`[deleteSchedule] Completed recalculation for class ${classId}`);
      }

      return {
        success: true,
        message: 'Schedule deleted successfully',
      };
    } catch (error) {
      throw new Error(`Service Error - deleteSchedule: ${error.message}`);
    }
  }

  /**
   * Toggle schedule active status
   */
  async toggleScheduleStatus(scheduleId, statusData) {
    try {
      if (!Number.isInteger(Number(scheduleId))) {
        throw new ValidationError('Invalid schedule ID');
      }

      const schedule = await this.repository.findById(Number(scheduleId));
      if (!schedule) {
        return { success: false, message: 'Schedule not found', data: null };
      }

      // Check if cancelling/restoring a single date
      const cancelledDate = this._sanitizeString(statusData?.cancelled_date);
      if (cancelledDate) {
        return await this.toggleSingleOccurrence(scheduleId, cancelledDate);
      }

      // Determine next state for all occurrences
      let nextState;
      if (Object.prototype.hasOwnProperty.call(statusData || {}, "is_active")) {
        nextState = this._parseBoolean(statusData.is_active);
      } else {
        nextState = !schedule.is_active;
      }

      const updatePayload = { is_active: nextState };
      if (nextState === false) {
          updatePayload.cancelled_dates = []; // Reset exceptions
      }

      await this.repository.update(Number(scheduleId), updatePayload);

      // Resync Enrollment after full Cancel/Restore
      if (schedule.class_id) {
          await this._syncClassSessions(schedule.class_id);
      }

      const updatedSchedule = await this.getScheduleById(Number(scheduleId));
      
      // Send email notification for full schedule toggle (cancel/restore all occurrences)
      if (updatedSchedule.success && updatedSchedule.data) {
        const action = nextState ? 'restored' : 'cancelled';
        console.log(`[toggleScheduleStatus] Sending email for full schedule ${action}`);
        this.emailService.notifyScheduleToggled(scheduleId, updatedSchedule.data, 'all occurrences', action).catch(error => {
          console.error('Failed to send full schedule toggle notification:', error.message);
        });
      }

      return updatedSchedule;
    } catch (error) {
      if (error instanceof ValidationError) throw error;
      throw new Error(`Service Error - toggleScheduleStatus: ${error.message}`);
    }
  }

  /**
   * Toggle single occurrence (cancel/restore specific date)
   */
  async toggleSingleOccurrence(scheduleId, dateStr) {
    try {
      const schedule = await this.repository.findById(Number(scheduleId));
      if (!schedule) {
        return {
          success: false,
          message: 'Schedule not found'
        };
      }

      // Check if it's a recurring schedule
      const isRecurring = !(
        schedule.effective_from &&
        schedule.effective_to &&
        this._formatDate(schedule.effective_from) === this._formatDate(schedule.effective_to)
      );

      if (!isRecurring) {
        return {
          success: false,
          message: 'Cannot cancel specific date for single-day schedule'
        };
      }

      // Validate date format
      const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
      if (!dateRegex.test(dateStr)) {
        throw new ValidationError('Invalid date format. Expected YYYY-MM-DD');
      }

      // Get current cancelled dates
      let cancelledDates = schedule.cancelled_dates || [];
      if (!Array.isArray(cancelledDates)) {
        cancelledDates = [];
      }

      const index = cancelledDates.indexOf(dateStr);

      if (index > -1) {
        // Restore: Remove from array
        cancelledDates.splice(index, 1);
      } else {
        // Cancel: Add to array
        cancelledDates.push(dateStr);
      }

      // Update schedule
      await this.repository.update(Number(scheduleId), {
        cancelled_dates: cancelledDates.length > 0 ? cancelledDates : null
      });

      if (schedule.class_id) {
          await this._syncClassSessions(schedule.class_id);
      }

      // Send email notification for toggle (cancel/restore)
      const updatedSchedule = await this.getScheduleById(Number(scheduleId));
      if (updatedSchedule.success && updatedSchedule.data) {
        const action = index > -1 ? 'restored' : 'cancelled';
        console.log(`[toggleSingleOccurrence] Sending email notification: action=${action}, date=${dateStr}, recipients=${updatedSchedule.data.class_id}`);
        this.emailService.notifyScheduleToggled(scheduleId, updatedSchedule.data, dateStr, action).catch(error => {
          console.error('Failed to send toggle notification:', error.message);
        });
      }

      return updatedSchedule;
    } catch (error) {
      if (error instanceof ValidationError) {
        throw error;
      }
      throw new Error(`Service Error - toggleSingleOccurrence: ${error.message}`);
    }
  }

  /**
   * Delete single occurrence (add to deleted_dates)
   */
  async deleteSingleOccurrence(scheduleId, dateToDelete) {
    try {
      const schedule = await this.repository.findById(Number(scheduleId));
      if (!schedule) {
        return { success: false, message: 'Schedule not found' };
      }

      let deleted = this._parseJsonArray(schedule.deleted_dates);

      if (!deleted.includes(dateToDelete)) {
        deleted.push(dateToDelete);
      }

      // Cleanup cancelled_dates if exists
      let cancelled = this._parseJsonArray(schedule.cancelled_dates);
      let newCancelled = cancelled.filter(d => d !== dateToDelete);

      await this.repository.update(Number(scheduleId), {
        deleted_dates: deleted,
        cancelled_dates: newCancelled
      });

      // Call sync function to deduct 1 session
      if (schedule.class_id) {
          await this._syncClassSessions(schedule.class_id);
      }

      // Send email notification for single occurrence deletion
      try {
        const updatedSchedule = await this.getScheduleById(Number(scheduleId));
        if (updatedSchedule.success && updatedSchedule.data) {
          console.log(`[deleteSingleOccurrence] Sending email notification: date=${dateToDelete}, schedule=${scheduleId}`);
          this.emailService.notifyScheduleToggled(scheduleId, updatedSchedule.data, dateToDelete, 'deleted').catch(error => {
            console.error('Failed to send delete single occurrence notification:', error.message);
          });
        }
      } catch (emailError) {
        console.error('Error preparing email notification for deleteSingleOccurrence:', emailError.message);
      }

      return { success: true, message: 'Single occurrence deleted successfully' };

    } catch (error) {
      throw new Error(`Service Error - deleteSingleOccurrence: ${error.message}`);
    }
  }
  /**
   * Edit single occurrence (create override for specific date)
   */
  async editSingleOccurrence(scheduleId, dateStr, updateData) {
    const transaction = await db.sequelize.transaction();
    try {
      const originalSchedule = await this.repository.findById(Number(scheduleId));
      if (!originalSchedule) {
        await transaction.rollback();
        return { success: false, message: 'Original schedule not found' };
      }

      // Create override schedule
      const overrideData = {
        ...updateData,
        is_single_day: true,
        single_date: dateStr,
        effective_from: dateStr,
        effective_to: dateStr,
        class_id: updateData.class_id || originalSchedule.class_id,
        room: updateData.room || originalSchedule.room, 
        start_time: updateData.start_time || originalSchedule.start_time,
        end_time: updateData.end_time || originalSchedule.end_time,
      };

      const payload = this._buildSchedulePayload(overrideData);
      await this._validateConflict(payload, Number(scheduleId));
      
      const createdSchedule = await db.Schedules.create(payload, { transaction });

      // Update original schedule
      let cancelled = this._parseJsonArray(originalSchedule.cancelled_dates);

      if (originalSchedule.is_active) {
        if (!cancelled.includes(dateStr)) {
          cancelled.push(dateStr);
        }
      } else {
        cancelled = cancelled.filter(d => d !== dateStr);
      }
      
      await db.Schedules.update(
        { cancelled_dates: cancelled },
        { 
          where: { schedule_id: scheduleId },
          transaction 
        }
      );

      await transaction.commit();

      // Send email notification for single occurrence edit
      try {
        // Get the original schedule data and new override schedule data
        const originalScheduleResult = await this.getScheduleById(Number(scheduleId));
        const overrideScheduleResult = await this.getScheduleById(createdSchedule.schedule_id);
        
        if (originalScheduleResult.success && originalScheduleResult.data &&
            overrideScheduleResult.success && overrideScheduleResult.data) {
          console.log(`[editSingleOccurrence] Sending email notification: date=${dateStr}, schedule=${scheduleId}, override=${createdSchedule.schedule_id}`);
          // Send with original schedule as oldData and override schedule as newData
          this.emailService.notifyScheduleUpdated(createdSchedule.schedule_id, originalScheduleResult.data, overrideScheduleResult.data).catch(error => {
            console.error('Failed to send edit single occurrence notification:', error.message);
          });
        }
      } catch (emailError) {
        console.error('Error preparing email notification for editSingleOccurrence:', emailError.message);
      }

      return { success: true, data: createdSchedule };

    } catch (error) {
      await transaction.rollback();
      throw new Error(`Service Error - editSingleOccurrence: ${error.message}`);
    }
  }

  /**
   * Build schedule payload from request data
   * @private
   */
  _buildSchedulePayload(body = {}) {
    const classId = this._parseInteger(body.class_id, "class_id");
    const startTime = this._normalizeTime(body.start_time, "start_time");
    const endTime = this._normalizeTime(body.end_time, "end_time");
    const lecturerId = body.lecturer_id ? this._parseInteger(body.lecturer_id, "lecturer_id") : null;

    if (startTime >= endTime) {
      throw new ValidationError("end_time must be after start_time");
    }

    const room = this._requireString(body.room, "room");
    const scheduleType = this._sanitizeString(body.schedule_type) || "lecture";
    const building = this._requireString(body.building, "building");
    const campus = this._sanitizeString(body.campus);
    const notes = this._sanitizeString(body.notes);

    const isOnline = this._parseBoolean(body.is_online);
    const onlineMeetingUrl = this._sanitizeString(body.online_meeting_url);
    if (isOnline && !onlineMeetingUrl) {
      throw new ValidationError("online_meeting_url is required when is_online is true");
    }

    const isSingleDay = this._parseBoolean(body.is_single_day);
    let effectiveFrom = this._sanitizeString(body.effective_from);
    let effectiveTo = this._sanitizeString(body.effective_to);
    let dayOfWeek = body.day_of_week !== undefined ? Number(body.day_of_week) : null;

    if (isSingleDay) {
      const singleDate = this._sanitizeString(body.single_date) || effectiveFrom || effectiveTo;
      if (!singleDate) {
        throw new ValidationError("single_date is required for single-day schedules");
      }
      effectiveFrom = singleDate;
      effectiveTo = singleDate;
      dayOfWeek = this._deriveDayOfWeekFromDate(singleDate);
    } else {
      if (!effectiveFrom) {
        throw new ValidationError("effective_from is required for recurring schedules");
      }
      if (!Number.isInteger(dayOfWeek)) {
        throw new ValidationError("day_of_week must be an integer between 1 and 7");
      }
      if (dayOfWeek < 1 || dayOfWeek > 7) {
        throw new ValidationError("day_of_week must be between 1 and 7");
      }

      if (effectiveTo) {
        const startDate = new Date(`${effectiveFrom}T00:00:00.000Z`);
        const endDate = new Date(`${effectiveTo}T00:00:00.000Z`);
        if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
          throw new ValidationError("Invalid effective_from/effective_to date");
        }
        if (endDate < startDate) {
          throw new ValidationError("effective_to must be on or after effective_from");
        }
      } else {
        effectiveTo = null;
      }
    }

    return {
      class_id: classId,
      day_of_week: dayOfWeek,
      start_time: startTime,
      end_time: endTime,
      effective_from: this._toDateValue(effectiveFrom, "effective_from"),
      effective_to: effectiveTo ? this._toDateValue(effectiveTo, "effective_to") : null,
      room,
      building,
      campus,
      schedule_type: scheduleType,
      is_active: body.is_active !== undefined ? this._parseBoolean(body.is_active) : true,
      is_online: isOnline,
      online_meeting_url: onlineMeetingUrl || null,
      notes,
      lecturer_id: lecturerId,
      is_single_day: isSingleDay,
      single_date: isSingleDay ? effectiveFrom : null, 
    };
  }
  async getLecturerOptions(deptId) {
      try {
          const lecturers = await this.repository.getLecturersByDepartment(deptId);
          return { success: true, data: lecturers };
      } catch(e) { throw e; }
  }

  /**
   * Format schedule record for response
   * @private
   */
  _formatScheduleRecord(scheduleInstance) {
    const schedule = scheduleInstance.get ? scheduleInstance.get({ plain: true }) : scheduleInstance;
    const classData = schedule.class || {};
    const courseData = classData.course || {};

    const classLecturers = classData.class_lecturer || [];
    const primaryLecturer = Array.isArray(classLecturers) 
        ? classLecturers.find(cl => cl.is_primary) || classLecturers[0]
        : classLecturers;
    
    const mainLecturer = primaryLecturer?.lecturer || {};
    const subLecturer = schedule.schedule_lecturer || {};

    const finalLecturer = (schedule.lecturer_id && subLecturer.user_id) 
        ? subLecturer 
        : mainLecturer;
    const finalUser = finalLecturer.user || {};

    const instructorName = finalUser.full_name || "TBA";

    return {
      schedule_id: schedule.schedule_id,
      class_id: schedule.class_id,
      class_code: classData.class_code || null,
      class_name: classData.class_name || null,
      course_id: courseData.course_id || null,
      course_code: courseData.course_code || null,
      course_name: courseData.course_name || classData.class_name || "Untitled class",
      department_id: courseData.department_id || null,
      semester_id: classData.semester_id || null,
      day_of_week: schedule.day_of_week,
      start_time: schedule.start_time,
      end_time: schedule.end_time,
      effective_from: this._formatDate(schedule.effective_from),
      effective_to: this._formatDate(schedule.effective_to),
      room: schedule.room,
      building: schedule.building,
      campus: schedule.campus,
      schedule_type: schedule.schedule_type,
      is_active: schedule.is_active,
      is_online: schedule.is_online,
      online_meeting_url: schedule.online_meeting_url,
      lecturer_id: finalLecturer.user_id || null,
      primary_lecturer_id: mainLecturer.user_id || null, // Add primary lecturer ID for notification filtering
      lecturer_rank: finalLecturer.academic_rank || '',
      lecturer_degree: finalLecturer.degree || '',
      lecturer_email: finalUser.email || '',
      instructor_name: instructorName,
      notes: schedule.notes,
      cancelled_dates: schedule.cancelled_dates || [],
      deleted_dates: schedule.deleted_dates || [],
      is_substitute: !!schedule.lecturer_id
    };
  }

  // sync individual class
  // async syncClassSessionsPublic(classId) {
  //     return await this._syncClassSessions(classId);
  // }

  // sync all
  async syncAllClassesPublic() {
    try {
      const classIds = await this.repository.getAllClassIds();
      
      const results = await Promise.allSettled(
        classIds.map(id => this._syncClassSessions(id))
      );

      const succeeded = results.filter(r => r.status === 'fulfilled').length;
      const failed = results.filter(r => r.status === 'rejected').length;

      if (failed > 0) {
        console.warn(`[Sync All] ${failed}/${classIds.length} classes failed to sync`);
      }

      return { 
        total: classIds.length,
        succeeded,
        failed
      };
    } catch (error) {
      console.error("Sync All Error:", error);
      throw error;
    }
  }
  //

  /**
   * Calculate and resync total class sessions
   */
  async _syncClassSessions(classId) {
    if (!classId) return;

    try {
      // get all ACTIVE schedule of the class
      const schedules = await this.repository.findAllByClassId(classId);
      
      let totalSessions = 0;

      // Iterate through each schedule to count sessions
      for (const sch of schedules) {

        if (sch.schedule_type === 'exam' || sch.schedule_type === 'review') continue;
        
        // Convert Date objects to strings for comparison
        const effectiveFromStr = this._formatDate(sch.effective_from);
        const effectiveToStr = this._formatDate(sch.effective_to);
        
        // if Single Day schedule
        if (sch.is_single_day || (effectiveFromStr === effectiveToStr)) {
             totalSessions += 1;
        } 
        // if Recurring schedule
        else {
             const occurrences = this._calculateOccurrences(
                 effectiveFromStr, 
                 effectiveToStr, 
                 sch.day_of_week
             );

             let cancelled = this._parseJsonArray(sch.cancelled_dates);
             let deleted = this._parseJsonArray(sch.deleted_dates);

             // Merge cancelled and deleted dates
             const excludedDates = new Set([...cancelled, ...deleted]);
             
             const sessionCount = Math.max(0, occurrences - excludedDates.size);
             totalSessions += sessionCount;
        }
      }

      // update to db
      await this.repository.updateEnrollmentTotalSessions(classId, totalSessions);

    } catch (error) {
      console.error(`Failed to sync class sessions for class ${classId}:`, error);
    }
  }

  // calculate exact occurrences
 _calculateOccurrences(startDateStr, endDateStr, dayOfWeek) {
    if (!startDateStr || !endDateStr || !dayOfWeek) return 0;
    
    const start = new Date(startDateStr + 'T00:00:00.000Z');
    const end = new Date(endDateStr + 'T00:00:00.000Z');

    let count = 0;
    let current = new Date(start);
    
    const targetJsDay = dayOfWeek % 7;

    while (current <= end) {
      if (current.getUTCDay() === targetJsDay) {
        count++;
      }
      current.setUTCDate(current.getUTCDate() + 1);
    }
    
    return count;
  }

  _formatDate(value) {
    if (!value) {
      return null;
    }
    const date = value instanceof Date ? value : new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString().split("T")[0];
  }

  _sanitizeString(value) {
    if (typeof value === "string") {
      return value.trim();
    }
    return value ?? null;
  }

  _requireString(value, fieldName) {
    const sanitized = this._sanitizeString(value);
    if (!sanitized) {
      throw new ValidationError(`${fieldName} is required`);
    }
    return sanitized;
  }

  _parseInteger(value, fieldName) {
    const parsed = Number(value);
    if (!Number.isInteger(parsed)) {
      throw new ValidationError(`${fieldName} must be an integer`);
    }
    return parsed;
  }

  _parseBoolean(value) {
    if (typeof value === "boolean") {
      return value;
    }
    if (typeof value === "string") {
      const normalized = value.trim().toLowerCase();
      if (["true", "1", "yes", "on"].includes(normalized)) {
        return true;
      }
      if (["false", "0", "no", "off"].includes(normalized)) {
        return false;
      }
    }
    return Boolean(value);
  }

  _normalizeTime(value, fieldName) {
    const sanitized = this._sanitizeString(value);
    if (!sanitized) {
      throw new ValidationError(`${fieldName} is required`);
    }
    const match = sanitized.match(/^([0-1]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
    if (!match) {
      throw new ValidationError(`${fieldName} must be in HH:mm format`);
    }
    return `${match[1]}:${match[2]}:${match[3] || "00"}`;
  }

  _toDateValue(value, fieldName = "date") {
    if (!value) {
      return null;
    }
    // add .000Z to force UTC
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError(`Invalid ${fieldName}`);
    }
    return parsed;
  }

  _deriveDayOfWeekFromDate(value) {
    // add .000Z and use getUTCDay()
    const parsed = new Date(`${value}T00:00:00.000Z`);
    if (Number.isNaN(parsed.getTime())) {
      throw new ValidationError("Invalid date for day_of_week derivation");
    }
    const day = parsed.getUTCDay();
    return day === 0 ? 7 : day;
  }

  // ---EMAIL NOTIFICATION--- 

  // Send email schedule created to student and lecturer
  async notifyScheduleCreated(scheduleId, scheduleData) {
    this.emailService.notifyScheduleCreated(scheduleId, scheduleData).catch(error => {
      console.error('Error in schedule created notification:', error.message);
    });
  }

  // Send email schedule updated to student and lecturer
  async notifyScheduleUpdated(scheduleId, oldData, newData) {
    this.emailService.notifyScheduleUpdated(scheduleId, oldData, newData).catch(error => {
      console.error('Error in schedule updated notification:', error.message);
    });
  }

  // Send email schedule deleted to student and lecturer
  async notifyScheduleDeleted(scheduleData) {
    this.emailService.notifyScheduleDeleted(scheduleData).catch(error => {
      console.error('Error in schedule deleted notification:', error.message);
    });
  }

  // Ensure the return type is an array
  _parseJsonArray(value) {
    if (Array.isArray(value)) return value;
    if (typeof value === 'string' && value.trim()) {
      try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? parsed : [];
      } catch (e) {
        console.warn('Failed to parse JSON array:', value, e.message);
        return [];
      }
    }
    return [];
  }
}

module.exports = new ScheduleService();