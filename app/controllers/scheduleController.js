'use strict';

const ScheduleService = require('../services/scheduleService');

class ScheduleController {
  constructor() {
    this.service = new ScheduleService();
  }

  // ========== VIEW ROUTES ==========

  /**
   * GET /admin/timetable
   * Render admin timetable page
   */
  getAdminTimetable = (req, res) => {
    res.render('management/admin/timetable', {
      layout: 'layouts/management',
      title: 'Timetable Management - Admin',
      role: 'admin'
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
      role: 'lecturer'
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
      role: 'student'
    });
  };

  // ========== API ROUTES ==========

  /**
   * GET /api/schedules
   * List all public schedules with filters
   */
  listPublicSchedules = async (req, res, next) => {
    try {
      const filters = req.query;
      
      // login
      // if (req.user && req.user.role === 'student' || req.user.role === 'Student') {
      //     filters.studentId = req.user.user_id; // Lấy ID từ token
      // }

      // test postman
      if (req.query.studentId) {
        filters.studentId = req.query.studentId;
      }

      //test giao dien
      // filters.studentId = 4;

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