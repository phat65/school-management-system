const AttendanceRepository = require('../repositories/attendanceRepository');
const { Enrollment, ClassLecturers, sequelize } = require('../models');
const { Op } = require('sequelize');

class AttendanceService {
  constructor() {
    this.repository = AttendanceRepository;
  }

  async getAttendanceRecords(classId, options = {}) {
    try {
      if (!classId) throw new Error('Class ID is required');

      const records = await this.repository.getAttendanceRecords(classId, options);
      
      return {
        success: true,
        data: records.map(r => this.formatAttendanceRecord(r))
      };
    } catch (error) {
      throw new Error(`Service Error - getAttendanceRecords: ${error.message}`);
    }
  }

  async checkClassPermission(classId, userId, userRole) {
    try {
      const classInfo = await this.repository.getClassInfo(classId);
      
      if (!classInfo) {
        throw new Error('Class not found');
      }

      // Check lecturer
      if (userRole === 'lecturer') {
        const isLecturer = await ClassLecturers.findOne({
          where: {
            class_id: classId,
            lecturer_id: userId,
            is_active: true
          }
        });
        
        if (isLecturer) return { allowed: true, classInfo };
        throw new Error('You are not the lecturer of this class');
      }

      // Check student
      if (userRole === 'student') {
        const isEnrolled = await Enrollment.findOne({
          where: {
            class_id: classId,
            student_id: userId,
            enrollment_status: { [Op.in]: ['enrolled', 'completed'] }
          }
        });
        
        if (isEnrolled) return { allowed: true, classInfo };
        throw new Error('You are not enrolled in this class');
      }

      // Check assistant (by department)
      if (userRole === 'assistant') {
        // Need to pass departmentId from controller
        return { allowed: true, classInfo, needsDepartmentCheck: true };
      }

      throw new Error('Insufficient permissions');
    } catch (error) {
      throw new Error(`Permission check failed: ${error.message}`);
    }
  }

  // Check if user can modify attendance
  async checkModifyPermission(classId, userId, userRole) {
    try {
      // Only lecturers and assistants can modify
      if (userRole === 'student') {
        throw new Error('Students cannot modify attendance records');
      }

      if (userRole === 'admin') return { allowed: true };

      if (userRole === 'lecturer') {
        const isLecturer = await ClassLecturers.findOne({
          where: {
            class_id: classId,
            lecturer_id: userId,
            is_active: true
          }
        });
        
        if (!isLecturer) {
          throw new Error('You are not the lecturer of this class');
        }
        return { allowed: true };
      }

      if (userRole === 'assistant') {
        return { allowed: true, needsDepartmentCheck: true };
      }

      throw new Error('Insufficient permissions to modify attendance');
    } catch (error) {
      throw new Error(`Permission check failed: ${error.message}`);
    }
  }

  // Mark attendance for multiple students in a class.
  async markAttendanceBulk(classId, records = [], options = {}) {
    const transaction = await sequelize.transaction();
    try {
      // Validation
      if (!classId) throw new Error('Class ID is required');
      if (!options.recorded_by) throw new Error('Recorded By (User ID) is required');

      // Fetch Enrolled Students (Whitelist)
      const enrolledStudents = await Enrollment.findAll({
        where: {
          class_id: classId,
          enrollment_status: { [Op.in]: ['enrolled', 'completed'] }
        },
        attributes: ['student_id']
      });

      const validStudentIds = new Set(enrolledStudents.map(e => e.student_id));
      
      // Determine Session Number
      let targetSession = options.session_number;
      if (targetSession === undefined || targetSession === null) {
          const currentMax = await this.repository.getMaxSessionNumber(classId);
          targetSession = currentMax + 1;
      }

      const finalPayload = [];
      const now = new Date();
      const context = { ...options, session_number: targetSession };

      if (options.create_for_all) {
        // Case A: Create records for ALL enrolled students (e.g., "Mark All Present")
        const inputMap = new Map(records.map(r => [Number(r.student_id), r]));
        
        for (const studentId of validStudentIds) {
          const input = inputMap.get(studentId) || {};
          finalPayload.push(this._buildRecordPayload(classId, studentId, input, context, now));
        }
      } else {
        // Case B: Process only provided records
        for (const rec of records) {
          const sId = Number(rec.student_id);
          if (!validStudentIds.has(sId)) {
            console.warn(`[AttendanceService] Student ${sId} not enrolled in Class ${classId}, skipping.`);
            continue; 
          }
          finalPayload.push(this._buildRecordPayload(classId, sId, rec, context, now));
        }
      }

      if (finalPayload.length === 0) {
         await transaction.rollback();
         return { success: false, message: 'No valid student records to process', data: [] };
      }

      const results = await this.repository.bulkUpsert(finalPayload, transaction);

      await transaction.commit();
      
      return {
        success: true,
        message: `Successfully processed ${finalPayload.length} records for Session ${targetSession}`,
        session_number: targetSession,
        data: results
      };

    } catch (error) {
      await transaction.rollback();
      throw new Error(`Service Error - markAttendanceBulk: ${error.message}`);
    }
  }

  // Update a single attendance record.
  async updateAttendanceRecord(identifier, updateData = {}, options = {}) {
    const transaction = await sequelize.transaction();
    try {
      if (!identifier) throw new Error('Attendance identifier is required');

      let whereClause = {};
      let isCompositeKey = false;

      if (typeof identifier === 'number' || (typeof identifier === 'string' && /^\d+$/.test(identifier))) {
        whereClause.attendance_id = Number(identifier);
      } else if (typeof identifier === 'object') {
        isCompositeKey = true;
        if (!identifier.class_id || !identifier.student_id) {
            throw new Error('Composite update requires class_id and student_id');
        }
        whereClause.class_id = identifier.class_id;
        whereClause.student_id = identifier.student_id;
        
        // Add specific session or date if provided to pinpoint record
        if (identifier.session_number) whereClause.session_number = identifier.session_number;
        if (identifier.attendance_date) whereClause.attendance_date = identifier.attendance_date;
      }

      const payload = { 
        ...updateData, 
        updated_at: new Date() 
      };
      
      // Attempt Update
      const updatedRecord = await this.repository.updateOne(whereClause, payload, transaction);

      // Handle "Not Found" -> Fallback to Create (Upsert Logic)
      if (!updatedRecord) {
        if (isCompositeKey) {
             await transaction.rollback(); // Rollback current attempt
             
             const context = {
                 recorded_by: updateData.recorded_by || options.recorded_by,
                 schedule_id: identifier.schedule_id,
                 session_number: identifier.session_number,
                 attendance_date: identifier.attendance_date,
                 create_for_all: false
             };
             
             const record = { 
                 student_id: identifier.student_id, 
                 ...updateData 
             };
             
             return await this.markAttendanceBulk(identifier.class_id, [record], context);
        }
        throw new Error('Attendance record ID not found');
      }

      await transaction.commit();
      return {
        success: true,
        message: 'Attendance record updated successfully',
        data: updatedRecord
      };

    } catch (error) {
      await transaction.rollback();
      throw new Error(`Service Error - updateAttendanceRecord: ${error.message}`);
    }
  }

  // Format attendance record
  formatAttendanceRecord(record) {
    const data = record.toJSON ? record.toJSON() : record;
    return {
      attendance_id: data.attendance_id,
      class_id: data.class_id,
      student_id: data.student_id,
      student_code: data.student?.student_code || null,
      student_name: data.student?.user?.full_name || null,
      schedule_id: data.schedule_id,
      session_number: data.session_number,
      attendance_date: data.attendance_date,
      status: data.status,
      check_in_time: data.check_in_time,
      notes: data.notes,
      recorded_by: data.recorded_by,
      created_at: data.created_at,
      updated_at: data.updated_at
    };
  }

  // Helper to normalize record object for database insertion
  _buildRecordPayload(classId, studentId, inputRecord, context, now) {
    // Determine Schedule ID
    const scheduleId = inputRecord.schedule_id || context.schedule_id || null;
    
    // Determine Session Number
    let sessionNum = inputRecord.session_number;
    if (sessionNum === undefined || sessionNum === null) {
        sessionNum = context.session_number;
    }
    
    // Determine Attendance Date
    let attDate = inputRecord.attendance_date || context.attendance_date;
    if (!attDate) {
        attDate = now.toISOString().split('T')[0]; // YYYY-MM-DD
    }

    return {
      class_id: classId,
      student_id: studentId,
      schedule_id: scheduleId ? Number(scheduleId) : null,
      session_number: sessionNum || null, 
      attendance_date: attDate,
      status: inputRecord.status || 'present', // Default to present
      check_in_time: inputRecord.status === 'present' ? (inputRecord.check_in_time ? new Date(inputRecord.check_in_time) : now) : null,
      notes: inputRecord.notes || null,
      recorded_by: context.recorded_by,
      created_at: now,
      updated_at: now
    };
  }
}

module.exports = new AttendanceService();