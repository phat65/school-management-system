const AttendanceRepository = require('../repositories/attendanceRepository');

class AttendanceService {
  constructor() {
    this.repository = new AttendanceRepository();
  }
  // Bulk-insert attendance for a class
  async markAttendanceBulk(classId, attendanceArray = [], options = {}) {
    try {
      // Debug logging removed for cleaner service
        if (!classId) {
        throw new Error('Class ID is required');
      }

      if (!Array.isArray(attendanceArray) || (attendanceArray.length === 0 && !options.create_for_all)) {
        throw new Error('attendanceArray must be a non-empty array (or set options.create_for_all = true to create for whole class)');
      }

      const allowed = ['absent', 'present', 'late', 'excused'];
      for (const rec of attendanceArray) {
        if (!rec.student_id) throw new Error('Each attendance record must include student_id');
        if (rec.status !== undefined && rec.status !== null) {
          if (!allowed.includes(rec.status)) throw new Error(`Invalid status for student ${rec.student_id}`);
        }
      }

      const uniqueRecordedBy = Array.from(new Set([
        ...attendanceArray.map(r => r.recorded_by).filter(Boolean),
        ...(options.recorded_by ? [options.recorded_by] : [])
      ]));
      if (uniqueRecordedBy.length === 0) {
        throw new Error('Bulk attendance requires recorded_by (lecturer/user id) to be provided');
      }
      if (uniqueRecordedBy.length > 1) {
        throw new Error('All attendance records must have the same recorded_by value');
      }

      for (const rec of attendanceArray) {
        if (rec.session_number !== undefined && rec.session_number !== null) {
          const n = Number(rec.session_number);
          if (!Number.isInteger(n) || n < 0) {
            throw new Error(`Invalid session_number for student ${rec.student_id}: ${rec.session_number}`);
          }
          rec.session_number = n;
        }
      }

      const created = await this.repository.createAttendanceBulk(classId, attendanceArray, options);

      return {
        success: true,
        message: `Created ${created.length} attendance records for class ${classId}`,
        data: created
      };
    } catch (error) {
      throw new Error(`Service Error - markAttendanceBulk: ${error.message}`);
    }
  }

  // Update a single attendance record -- use attendance_id or unique keys
  async updateAttendanceRecord(identifier, updateData = {}, options = {}) {
    try {
      if (!identifier) {
        throw new Error('Attendance identifier is required');
      }

      if (!updateData || Object.keys(updateData).length === 0) {
        throw new Error('No update data provided');
      }

      const updated = await this.repository.updateAttendanceRecord(identifier, updateData, options);

      return {
        success: true,
        message: `Attendance record updated successfully (id=${updated.attendance_id})`,
        data: updated
      };
    } catch (error) {
      throw new Error(`Service Error - updateAttendanceRecord: ${error.message}`);
    }
  }
}

module.exports = AttendanceService;
