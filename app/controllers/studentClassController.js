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

      const result = await this.studentClassService.getStudentsByClassWithAttendance(classId);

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
}

module.exports = StudentClassController;