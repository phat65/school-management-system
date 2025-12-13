const AttendanceService = require('../services/attendanceService');

class AttendanceController {
  constructor() {
    this.attendanceService = new AttendanceService();
  }

  // POST /classes/:classId/attendance/bulk
  async postBulkAttendance(req, res) {
    try {
      const { classId } = req.params;
      const body = req.body || {};
      const resolvedClassId = Number(classId || body.class_id);

      // Normalize input: body can be array or object with array
      let attendanceArray = [];
      if (Array.isArray(body)) attendanceArray = body;
      else if (Array.isArray(body.attendanceArray)) attendanceArray = body.attendanceArray;
      else if (Array.isArray(body.attendances)) attendanceArray = body.attendances;

      // Extract Context from body (Global settings for this batch)
      const options = {
        recorded_by: body.recorded_by || (req.user && req.user.sub) || null,
        schedule_id: body.schedule_id,
        session_number: body.session_number,
        attendance_date: body.attendance_date,
        // Auto-create for all students if requested OR if array is empty but contexts are provided
        create_for_all: (body.create_for_all === true || body.create_for_all === 'true' || (attendanceArray.length === 0 && !body.attendanceArray))
      };

      const result = await this.attendanceService.markAttendanceBulk(resolvedClassId, attendanceArray, options);

      return res.status(201).json(result);
    } catch (error) {
      console.error('[AttendanceController] Bulk Error:', error);
      return res.status(400).json({ success: false, message: error.message, data: null });
    }
  }

  // PATCH /classes/:classId/attendance
  async patchAttendance(req, res) {
    try {
      const { classId } = req.params;
      const body = req.body || {};
      const resolvedClassId = Number(classId || body.class_id);

      // Determine Identifier (ID or Composite Keys)
      let identifier = null;

      if (body.attendance_id) {
        identifier = Number(body.attendance_id);
      } else {
        // Use composite keys
        identifier = {
          class_id: resolvedClassId,
          student_id: body.student_id ? Number(body.student_id) : undefined,
          attendance_date: body.attendance_date,
          schedule_id: body.schedule_id ? Number(body.schedule_id) : undefined,
          session_number: body.session_number !== undefined ? Number(body.session_number) : undefined
        };
      }

      // Prepare Update Data
      const updateData = { ...body };
      
      // Cleanup: remove keys used for identification from the update payload
      delete updateData.attendance_id;
      delete updateData.class_id;
      delete updateData.student_id; 
      
      // Ensure recorded_by is present
      if (!updateData.recorded_by && req.user && req.user.sub) {
          updateData.recorded_by = req.user.sub;
      }

      const result = await this.attendanceService.updateAttendanceRecord(identifier, updateData);

      return res.status(200).json(result);
    } catch (error) {
      console.error('[AttendanceController] Patch Error:', error);
      return res.status(400).json({ success: false, message: error.message, data: null });
    }
  }
}

module.exports = AttendanceController;