'use strict';
const StudentClassService = require('../services/studentClassService');
const { parseErrorMessage } = require('../utils/errorHelper');

class StudentClassController {
  constructor() {
    this.studentClassService = StudentClassService;
  }

  // ===== API METHODS =====

  getStudentsByClass = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);

      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const result = await this.studentClassService.getStudentsByClass(classId);

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getStudentsByClass:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };

  getStudentsByClassPaginated = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);

      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const { 
        limit = 10, 
        offset = 0, 
        sortBy = 'last_name', 
        sortOrder = 'ASC', 
        search 
      } = req.query;

      // Validate pagination parameters
      const parsedLimit = parseInt(limit);
      const parsedOffset = parseInt(offset);

      if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
        return res.status(400).json({
          success: false,
          message: 'Limit must be between 1 and 100'
        });
      }

      if (isNaN(parsedOffset) || parsedOffset < 0) {
        return res.status(400).json({
          success: false,
          message: 'Offset must be 0 or greater'
        });
      }

      const result = await this.studentClassService.getStudentsByClassPaginated(classId, {
        limit: parsedLimit,
        offset: parsedOffset,
        sortBy,
        sortOrder: sortOrder.toUpperCase(),
        search
      });

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getStudentsByClassPaginated:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };

  getStudentsByClassWithAttendance = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);

      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const { sessionNumber, scheduleId } = req.query;

      const result = await this.studentClassService.getStudentsByClassWithAttendance(classId);

      // Filter by session number or schedule ID if provided
      if (result.success && result.data && (sessionNumber || scheduleId)) {
        const sNum = sessionNumber && sessionNumber !== '' ? parseInt(sessionNumber) : null;
        const sId = scheduleId && scheduleId !== '' ? parseInt(scheduleId) : null;

        if ((sNum !== null && isNaN(sNum)) || (sId !== null && isNaN(sId))) {
          return res.status(400).json({
            success: false,
            message: 'Invalid sessionNumber or scheduleId'
          });
        }

        result.data = result.data.map(enrollment => {
          const records = enrollment.attendance_records || enrollment.attendance || [];
          const allRecords = Array.isArray(records) ? records : [];
          
          const filteredRecords = allRecords.filter(record => {
            if (!record) return false;
            
            // Filter by session number
            if (sNum !== null) {
              if (record.session_number === undefined || record.session_number === null) {
                return false;
              }
              if (parseInt(record.session_number) !== sNum) {
                return false;
              }
            }

            // Filter by schedule ID
            if (sId !== null) {
              if (record.schedule_id === undefined || record.schedule_id === null) {
                return false;
              }
              if (parseInt(record.schedule_id) !== sId) {
                return false;
              }
            }

            return true;
          });
          
          return {
            ...enrollment,
            attendance_records: filteredRecords,
            attendance_all: allRecords
          };
        });
      }

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getStudentsByClassWithAttendance:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };

  getStudentsByClassWithGrades = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);

      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const result = await this.studentClassService.getStudentsByClassWithGrades(classId);

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getStudentsByClassWithGrades:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };

  getStudentsByClassWithSummary = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);

      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const result = await this.studentClassService.getStudentsByClassWithSummary(classId);

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getStudentsByClassWithSummary:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };

  getClassByIdWithSchedules = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);

      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const { includeInactive = 'false' } = req.query;

      const result = await this.studentClassService.getClassByIdWithSchedules(classId, {
        includeInactive: includeInactive === 'true' || includeInactive === true
      });

      // Return 404 if class not found
      if (!result.success) {
        return res.status(404).json(result);
      }

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getClassByIdWithSchedules:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };

  getAllStudentsInClass = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);

      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const result = await this.studentClassService.getAllStudentsInClass(classId);

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getAllStudentsInClass:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };
}

module.exports = new StudentClassController();