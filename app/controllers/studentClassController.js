const StudentClassService = require('../services/studentClassService');

class StudentClassController {
  constructor() {
    this.studentClassService = new StudentClassService();
  }

  async getStudentsByClass(req, res) {
    try {
      const { classId } = req.params;

      const result = await this.studentClassService.getStudentsByClass(classId);

      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null
      });
    }
  }

  async getStudentsByClassPaginated(req, res) {
    try {
      const { classId } = req.params;
      const { limit = 10, offset = 0, sortBy = 'last_name', sortOrder = 'ASC', search } = req.query;

      const result = await this.studentClassService.getStudentsByClassPaginated(classId, {
        limit: parseInt(limit),
        offset: parseInt(offset),
        sortBy,
        sortOrder,
        search
      });

      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null
      });
    }
  }

  async getStudentsByClassWithAttendance(req, res) {
    try {
      const { classId } = req.params;
      const { sessionNumber, scheduleId } = req.query;

      const result = await this.studentClassService.getStudentsByClassWithAttendance(classId);

      // If caller requested a specific sessionNumber or scheduleId, filter attendance_records
      if (result && result.data && (sessionNumber !== undefined || scheduleId !== undefined)) {
        const sNum = sessionNumber !== undefined && sessionNumber !== null && sessionNumber !== '' ? Number(sessionNumber) : null;
        const sId = scheduleId !== undefined && scheduleId !== null && scheduleId !== '' ? Number(scheduleId) : null;
        result.data = result.data.map(enrollment => {
          const recs = enrollment.attendance_records || enrollment.attendance || [];
          // keep a copy of the full attendance list so frontend can fallback
          const all = Array.isArray(recs) ? recs : [];
          const filtered = all.filter(a => {
            if (!a) return false;
            if (sNum !== null && (a.session_number === undefined || a.session_number === null)) return false;
            if (sNum !== null && Number(a.session_number) !== sNum) return false;
            if (sId !== null && (a.schedule_id === undefined || a.schedule_id === null)) return false;
            if (sId !== null && Number(a.schedule_id) !== sId) return false;
            return true;
          });
          return Object.assign({}, enrollment, { attendance_records: filtered, attendance_all: all });
        });
      }

      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null
      });
    }
  }

  async getStudentsByClassWithGrades(req, res) {
    try {
      const { classId } = req.params;

      const result = await this.studentClassService.getStudentsByClassWithGrades(classId);

      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null
      });
    }
  }

  async getStudentsByClassWithSummary(req, res) {
    try {
      const { classId } = req.params;

      const result = await this.studentClassService.getStudentsByClassWithSummary(classId);

      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null
      });
    }
  }

  async getClassByIdWithSchedules(req, res) {
    try {
      const { classId } = req.params;
      const { includeInactive = 'false' } = req.query;

      const result = await this.studentClassService.getClassByIdWithSchedules(classId, {
        includeInactive: includeInactive === 'true' || includeInactive === true
      });

      // If not found, return 404
      if (!result.success) {
        return res.status(404).json(result);
      }

      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null
      });
    }
  }

  async getAllStudentsInClass(req, res) {
    try {
      const { classId } = req.params;

      const result = await this.studentClassService.getAllStudentsInClass(classId);

      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
        data: null
      });
    }
  }
}

module.exports = StudentClassController;