'use strict';

const ScheduleService = require('../services/scheduleService');
const navigation = require('../config/navigation');

class ScheduleController {
  constructor() {
    this.service = new ScheduleService();
  }

  // ========== VIEW ROUTES ==========

  /**
   * GET /assistant/timetable
   * Render assistant timetable page
   */
  getAssistantTimetable = (req, res) => {
    res.render('management/assistant/timetable', {
      layout: 'layouts/management',
      title: 'Timetable Management - Assistant',
      role: 'assistant',
      navItems: navigation.assistant
    });
  };

  /**
   * GET /lecturer/timetable
   * Render lecturer timetable page
   */
  getLecturerTimetable = (req, res) => {
    res.render('management/lecturer/timetable', {
      layout: 'layouts/management',
      title: 'My Timetable - Lecturer',
      role: 'lecturer',
      navItems: navigation.lecturer
    });
  };

  /**
   * GET /student/timetable
   * Render student timetable page
   */
  getStudentTimetable = (req, res) => {
    res.render('management/student/timetable', {
      layout: 'layouts/management',
      title: 'My Timetable - Student',
      role: 'student',
      navItems: navigation.student
    });
  };

  // ========== API ROUTES ==========

  /**
   * GET /api/schedules
   * List all public schedules with filters
   */
  listPublicSchedules = async (req, res, next) => {
    try {
      const filters = { ...req.query };

      // KIỂM TRA QUYỀN VÀ GÁN ID TƯƠNG ỨNG
      if (req.user) {
          // 1. Nếu là Student -> Chỉ hiện môn đang học
          if (req.user.Student) {
              // Ưu tiên lấy ID từ bảng Student, fallback về User ID
              filters.studentId = req.user.Student.user_id || req.user.user_id;
          } 
          
          // 2. Nếu là Lecturer -> Chỉ hiện môn mình dạy
          else if (req.user.Lecturer) {
              // Ưu tiên lấy ID từ bảng Lecturer (nếu cấu trúc user có), fallback về User ID
              filters.lecturerId = req.user.Lecturer.user_id || req.user.user_id;
          }
          
          // 3. Nếu là Assistant -> Xem được tất cả
      } 
      
      // Fallback cho test qua URL (nếu cần thiết, không thì có thể xóa)
      else {
          if (req.query.studentId) filters.studentId = req.query.studentId;
          if (req.query.lecturerId) filters.lecturerId = req.query.lecturerId;
      }

      // Gọi Service
      const result = await this.service.getSchedules(filters);

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }
      
      return res.json({
        status: 'success',
        meta: result.meta,
        data: result.data
      });

    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  /**
   * POST /api/schedules
   * Create new schedule
   */
  createSchedule = async (req, res, next) => {
    try {
      const result = await this.service.createSchedule(req.body);

      if (!result.success) {
        return res.status(400).json({
          status: 'error',
          message: result.message
        });
      }

      return res.status(201).json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };
  
  /**
   * GET /api/schedules/options/classes
   * Get list of classes for dropdown
   */
  getClassOptions = async (req, res, next) => {
    try {
      const result = await this.service.getClassOptions();
      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PUT /api/schedules/:scheduleId
   * Update schedule
   */
  updateSchedule = async (req, res, next) => {
    try {
      const result = await this.service.updateSchedule(
        req.params.scheduleId,
        req.body
      );

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  /**
   * DELETE /api/schedules/:scheduleId
   * Delete schedule
   */
  deleteSchedule = async (req, res, next) => {
    try {
      const result = await this.service.deleteSchedule(req.params.scheduleId);

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        message: result.message
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * PATCH /api/schedules/:scheduleId/cancel
   * Toggle schedule active status
   */
  toggleScheduleStatus = async (req, res, next) => {
    try {
      const result = await this.service.toggleScheduleStatus(
        req.params.scheduleId,
        req.body
      );

      if (!result.success) {
        return res.status(404).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  /**
   * PATCH /api/schedules/:scheduleId/occurrence/:date
   * Edit single occurrence of recurring schedule
   */
  editSingleOccurrence = async (req, res, next) => {
    try {
      const result = await this.service.editSingleOccurrence(
        req.params.scheduleId,
        req.params.date,
        req.body
      );

      if (!result.success) {
        return res.status(400).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };

  /**
   * DELETE /api/schedules/:scheduleId/occurrence/:date
   * Delete single occurrence of recurring schedule
   */
  deleteSingleOccurrence = async (req, res, next) => {
    try {
      const result = await this.service.deleteSingleOccurrence(
        req.params.scheduleId,
        req.params.date
      );

      if (!result.success) {
        return res.status(400).json({
          status: 'error',
          message: result.message
        });
      }

      return res.json({
        status: 'success',
        message: 'Single occurrence deleted successfully',
        data: result.data
      });
    } catch (error) {
      if (error.name === 'ValidationError') {
        return res.status(400).json({
          status: 'error',
          message: error.message
        });
      }
      next(error);
    }
  };
}

module.exports = new ScheduleController();