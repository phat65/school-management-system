const AttendanceService = require('../services/attendanceService');

class AttendanceController {
  constructor() {
    this.attendanceService = new AttendanceService();
  }
    async postBulkAttendance(req, res) {
    try {
      const { classId } = req.params;
      const body = req.body || {};

      // Log incoming bulk attendance requests for debugging
      console.info('[REQUEST] POST /classes/%s/attendance/bulk - body keys:', classId, Object.keys(body));
      try { console.debug('[REQUEST BODY]', JSON.stringify(body)); } catch(e) {}


      const resolvedClassId = classId || body.class_id;

      let attendanceArray = [];
      if (Array.isArray(body)) attendanceArray = body;
      else if (Array.isArray(body.attendanceArray)) attendanceArray = body.attendanceArray;
      else if (Array.isArray(body.attendances)) attendanceArray = body.attendances;


      // if a schedule_id, recorded_by or session_number is provided at top-level, apply them to each record when not present
      if (body.schedule_id) {
        attendanceArray = attendanceArray.map(rec => ({ schedule_id: body.schedule_id, ...rec }));
      }
      if (body.recorded_by) {
        attendanceArray = attendanceArray.map(rec => ({ recorded_by: body.recorded_by, ...rec }));
      }
      if (body.session_number !== undefined && body.session_number !== null) {
        attendanceArray = attendanceArray.map(rec => ({ session_number: rec.session_number || body.session_number, ...rec }));
      }
      if (req.user && req.user.sub) {
        attendanceArray = attendanceArray.map(rec => ({ recorded_by: rec.recorded_by || req.user.sub, ...rec }));
      }
      const explicitCreateForAll = body.create_for_all === true || body.create_for_all === 'true';
      const options = {
        create_for_all: explicitCreateForAll || (attendanceArray.length === 0),
        recorded_by: body.recorded_by || (req.user && req.user.sub) || undefined,
        session_number: body.session_number !== undefined ? body.session_number : undefined,
        schedule_id: body.schedule_id !== undefined ? body.schedule_id : undefined,
        attendance_date: body.attendance_date !== undefined ? body.attendance_date : undefined
      };


      const result = await this.attendanceService.markAttendanceBulk(resolvedClassId, attendanceArray, options);

      return res.status(201).json(result);
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message, data: null });
    }
  }

  async patchAttendance(req, res) {
    try {
      const { classId } = req.params;
      const body = req.body || {};

      // Log incoming patch attendance requests for debugging
      console.info('[REQUEST] PATCH /classes/%s/attendance - body keys:', classId, Object.keys(body));
      try { console.debug('[REQUEST BODY]', JSON.stringify(body)); } catch(e) {}

      // Accept either attendance_id or composite unique keys
      let identifier = null;

      if (body.attendance_id) {
        identifier = Number(body.attendance_id);
      } else {
        // composite keys: class_id (param or body), student_id, attendance_date; optional schedule_id, session_number
        const resolvedClassId = classId || body.class_id;
        const keysCandidate = {
          class_id: resolvedClassId ? Number(resolvedClassId) : undefined,
          student_id: body.student_id !== undefined ? Number(body.student_id) : undefined,
          attendance_date: body.attendance_date,
          schedule_id: body.schedule_id !== undefined ? Number(body.schedule_id) : undefined,
          session_number: body.session_number !== undefined ? Number(body.session_number) : undefined
        };

        identifier = keysCandidate;
      }

      // Build the update object - same shape as service expects
      // Prevent clients from updating id fields accidentally
      const updateData = { ...body };
      delete updateData.attendance_id;
      delete updateData.class_id;

      const result = await this.attendanceService.updateAttendanceRecord(identifier, updateData);

      return res.status(200).json(result);
    } catch (error) {
      return res.status(400).json({ success: false, message: error.message, data: null });
    }
  }
}

module.exports = AttendanceController;