'use strict';

const ScheduleService = require('../services/scheduleService');
const navigation = require('../config/navigation');

class ScheduleController {
  constructor() {
    this.service = new ScheduleService();
  }

  getAssistantTimetable = (req, res) => {
    const assistantDeptId = (req.user && req.user.Assistant) ? req.user.Assistant.department_id : null;
    res.render('management/assistant/timetable', {
      layout: 'layouts/management',
      pageJS: '/js/modules/common/timetable.js', 
      pageCSS: '/css/modules/management/common/_timetable.css',
      title: 'Timetable Management - Assistant',
      role: 'assistant',
      navItems: navigation.assistant,
      userDeptId: assistantDeptId
    });
  };

  getLecturerTimetable = (req, res) => {
    res.render('management/lecturer/timetable', {
      layout: 'layouts/management',
      pageJS: '/js/modules/common/timetable.js', 
      pageCSS: '/css/modules/management/common/_timetable.css',
      title: 'My Timetable - Lecturer',
      role: 'lecturer',
      navItems: navigation.lecturer
    });
  };

  getStudentTimetable = (req, res) => {
    res.render('management/student/timetable', {
      layout: 'layouts/management',
      pageJS: '/js/modules/common/timetable.js', 
      pageCSS: '/css/modules/management/common/_timetable.css',
      title: 'My Timetable - Student',
      role: 'student',
      navItems: navigation.student
    });
  };

  listPublicSchedules = async (req, res, next) => {
    try {
      const filters = { ...req.query };

      if (req.user) {
        if (req.user.Student) {
          filters.studentId = req.user.Student.user_id || req.user.user_id;
        }
        else if (req.user.Lecturer) {
          filters.lecturerId = req.user.Lecturer.user_id || req.user.user_id;
        }
        else if (req.user.Assistant) {
        }
      } else {
        if (req.query.studentId) filters.studentId = req.query.studentId;
        if (req.query.lecturerId) filters.lecturerId = req.query.lecturerId;
      }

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

  getLecturerOptions = async (req, res, next) => {
    try {
        const deptId = (req.user && req.user.Assistant) ? req.user.Assistant.department_id : null;
        const result = await this.service.getLecturerOptions(deptId);
  
        return res.json({ status: 'success', data: result.data });
    } catch (error) {
        next(error);
    }
  }

  getClassOptions = async (req, res, next) => {
    try {
      const filters = {};
      if (req.user && req.user.Assistant) {
          const deptId = req.user.Assistant.department_id;
          if (deptId) {
              filters.departmentId = deptId;
          }
      }
      const result = await this.service.getClassOptions(filters);
      return res.json({
        status: 'success',
        data: result.data
      });
    } catch (error) {
      next(error);
    }
  };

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