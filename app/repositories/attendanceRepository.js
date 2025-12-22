const { Attendance, Students, Users, Classes, Courses, Schedules } = require('../models');
const { Op } = require('sequelize');

class AttendanceRepository {
  // Get attendance records with filters
  async getAttendanceRecords(classId, options = {}) {
    try {
      const whereClause = { class_id: classId };
      
      if (options.attendance_date) {
        whereClause.attendance_date = options.attendance_date;
      }
      
      if (options.session_number !== null && options.session_number !== undefined) {
        whereClause.session_number = options.session_number;
      }
      
      if (options.student_id) {
        whereClause.student_id = options.student_id;
      }

      const records = await Attendance.findAll({
        where: whereClause,
        include: [
          {
            model: Students,
            as: 'student',
            attributes: ['student_code', 'user_id'],
            include: [{
              model: Users,
              as: 'user',
              attributes: ['first_name', 'last_name', 'full_name']
            }]
          },
          {
            model: Schedules,
            as: 'schedule',
            required: false,
            attributes: ['schedule_id', 'start_time', 'end_time', 'room']
          }
        ],
        order: [
          ['attendance_date', 'DESC'],
          ['session_number', 'DESC'],
          [{ model: Students, as: 'student' }, 'student_code', 'ASC']
        ]
      });

      return records;
    } catch (error) {
      throw new Error(`Repository Error - getAttendanceRecords: ${error.message}`);
    }
  }

  // Get class info to verify permission
  async getClassInfo(classId) {
    try {
      return await Classes.findOne({
        where: { class_id: classId },
        include: [{
          model: Courses,
          as: 'course',
          attributes: ['course_id', 'department_id']
        }],
        attributes: ['class_id', 'class_name', 'course_id']
      });
    } catch (error) {
      throw new Error(`Repository Error - getClassInfo: ${error.message}`);
    }
  }

  // Bulk Upsert (Create or Update) attendance records.
  async bulkUpsert(attendancePayloads, transaction) {
    try {
      const updateFields = [
        'status', 
        'check_in_time', 
        'notes', 
        'recorded_by',
        'recorded_at',
        'session_number',
        'schedule_id',
        'updated_at'
      ];

      const result = await Attendance.bulkCreate(attendancePayloads, {
        updateOnDuplicate: updateFields,
        transaction: transaction,
        validate: true
      });

      return result;
    } catch (error) {
      throw new Error(`Repository Error - bulkUpsert: ${error.message}`);
    }
  }

  // Update a single record.
  async updateOne(whereClause, updateData, transaction) {
    try {
      const [updatedCount] = await Attendance.update(updateData, {
        where: whereClause,
        transaction: transaction
      });
      
      if (updatedCount === 0) return null;

      return await Attendance.findOne({ 
        where: whereClause, 
        transaction 
      });
    } catch (error) {
      throw new Error(`Repository Error - updateOne: ${error.message}`);
    }
  }

  // Get max session number for a class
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
}

module.exports = new AttendanceRepository();