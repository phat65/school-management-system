'use strict';
const ScheduleService = require('../services/scheduleService');
const navigation = require('../config/navigation');
const db = require('../models');
const { parseErrorMessage } = require('../utils/errorHelper');

class ScheduleController {
  constructor() {
    this.service = ScheduleService;
  }

  // ===== VIEW METHODS =====

  getAssistantTimetable = (req, res) => {
    try {
      const assistantDeptId = req.user?.Assistant?.department_id || null;
      
      res.render('management/assistant/timetable', {
        layout: 'layouts/management',
        pageJS: '/js/modules/common/timetable/main.js',
        pageCSS: '/css/modules/management/common/_timetable.css',
        title: 'Timetable Management - Assistant',
        role: 'assistant',
        navItems: navigation.assistant,
        user: req.user,
        userDeptId: assistantDeptId
      });
    } catch (error) {
      console.error('Controller Error - getAssistantTimetable:', error);
      res.status(500).render('error', { 
        message: 'Server Error', 
        error: parseErrorMessage(error) 
      });
    }
  };

  getLecturerTimetable = async (req, res) => {
    try {
      const userId = req.user?.user_id || req.user?.id;
      
      if (!userId) {
        return res.status(403).json({
          success: false,
          message: 'User information not found'
        });
      }

      let isHead = false;
      let headDeptId = null;

      // Check if the user is a Head Lecturer
      const department = await db.Departments.findOne({
        where: { head_lecturer_id: userId }
      });
      
      if (department) {
        isHead = true;
        headDeptId = department.department_id;
      }

      res.render('management/lecturer/timetable', {
        layout: 'layouts/management',
        pageJS: '/js/modules/common/timetable/main.js',
        pageCSS: '/css/modules/management/common/_timetable.css',
        title: 'My Timetable - Lecturer',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        isHeadLecturer: isHead,
        headDeptId: headDeptId
      });
    } catch (error) {
      console.error('Controller Error - getLecturerTimetable:', error);
      res.status(500).render('error', { 
        message: 'Server Error', 
        error: parseErrorMessage(error) 
      });
    }
  };

  getStudentTimetable = (req, res) => {
    try {
      res.render('management/student/timetable', {
        layout: 'layouts/management',
        pageJS: '/js/modules/common/timetable/main.js',
        pageCSS: '/css/modules/management/common/_timetable.css',
        title: 'My Timetable - Student',
        role: 'student',
        navItems: navigation.student,
        user: req.user
      });
    } catch (error) {
      console.error('Controller Error - getStudentTimetable:', error);
      res.status(500).render('error', { 
        message: 'Server Error', 
        error: parseErrorMessage(error) 
      });
    }
  };

  // ===== API METHODS =====

  listPublicSchedules = async (req, res) => {
    try {
      const filters = { ...req.query };
      let currentUserInfo = null;

      if (req.user) {
        const userId = req.user.user_id || req.user.id;

        // Student role
        if (req.user.Student || req.user.role === 'student') {
          filters.studentId = req.user.Student?.user_id || userId;
        } 
        // Assistant role
        else if (req.user.Assistant || req.user.role === 'assistant') {
          if (req.query.departmentId === 'all') {
            delete filters.departmentId;
          } else {
            const assistantDeptId = req.user.Assistant?.department_id || null;
            filters.departmentId = req.query.departmentId || assistantDeptId;
          }
        }
        // Lecturer role (Standard & Head)
        else if (req.user.role === 'lecturer' || req.user.Lecturer) {
          currentUserInfo = { id: userId, role: 'lecturer' };

          // Check if Head Lecturer
          const headDept = await db.Departments.findOne({ 
            where: { head_lecturer_id: userId } 
          });

          if (headDept) {
            currentUserInfo.isHead = true;
            
            // Head Lecturer can view all departments or specific one
            if (req.query.departmentId === 'all') {
              delete filters.departmentId;
            } else {
              filters.departmentId = req.query.departmentId || headDept.department_id;
            }
            
            // Head Lecturer can filter by other lecturers
            if (req.query.lecturerId) {
              filters.scheduleLecturerId = req.query.lecturerId;
            }
          } else {
            // Standard Lecturer - only see schedules assigned to them (via schedule.lecturer_id)
            currentUserInfo.isHead = false;
            filters.scheduleLecturerId = userId;
          }
        }
      } else {
        // Public access (if allowed)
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
      console.error('Controller Error - listPublicSchedules:', error);
      return res.status(500).json({
        status: 'error',
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  };

  createSchedule = async (req, res) => {
    try {
      if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Schedule data is required' 
        });
      }

      const result = await this.service.createSchedule(req.body);
      
      if (!result.success) {
        return res.status(400).json({ 
          status: 'error', 
          message: result.message 
        });
      }

      // Send an email notifying of the new schedule
      if (result.data) {
        this.service.notifyScheduleCreated(result.data.schedule_id, result.data).catch(error => {
          console.error('Error in email notification:', error);
        });
      }

      return res.status(201).json({ 
        status: 'success', 
        data: result.data 
      });
    } catch (error) {
      console.error('Controller Error - createSchedule:', error);
      const errorMessage = parseErrorMessage(error);
      
      if (error.name === 'ValidationError') {
        return res.status(400).json({ 
          status: 'error', 
          message: errorMessage 
        });
      }

      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: errorMessage 
      });
    }
  };

  updateSchedule = async (req, res) => {
    try {
      const scheduleId = parseInt(req.params.scheduleId);

      if (!scheduleId || isNaN(scheduleId)) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Invalid schedule ID' 
        });
      }

      if (!req.body || Object.keys(req.body).length === 0) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'No update data provided' 
        });
      }

      // Get the old data schedule for comparison
      const oldScheduleResult = await this.service.getScheduleById(scheduleId);
      const oldData = oldScheduleResult.data;

      const result = await this.service.updateSchedule(scheduleId, req.body);
      
      if (!result.success) {
        return res.status(404).json({ 
          status: 'error', 
          message: result.message 
        });
      }

      // Send an email notifying of the update schedule
      if (oldData && result.data) {
        this.service.notifyScheduleUpdated(scheduleId, oldData, result.data).catch(error => {
          console.error('Error in email notification:', error);
        });
      }

      return res.json({ 
        status: 'success', 
        data: result.data 
      });
    } catch (error) {
      console.error('Controller Error - updateSchedule:', error);
      const errorMessage = parseErrorMessage(error);
      
      if (error.name === 'ValidationError') {
        return res.status(400).json({ 
          status: 'error', 
          message: errorMessage 
        });
      }

      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: errorMessage 
      });
    }
  };

  deleteSchedule = async (req, res) => {
    try {
      const scheduleId = parseInt(req.params.scheduleId);

      if (!scheduleId || isNaN(scheduleId)) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Invalid schedule ID' 
        });
      }

      // Get the old data schedule for comparison
      const scheduleResult = await this.service.getScheduleById(scheduleId);
      const scheduleData = scheduleResult.data;

      const result = await this.service.deleteSchedule(scheduleId);
      
      if (!result.success) {
        return res.status(404).json({ 
          status: 'error', 
          message: result.message 
        });
      }

      // Send an email notifying of the delete schedule
      if (scheduleData) {
        this.service.notifyScheduleDeleted(scheduleData).catch(error => {
          console.error('Error in email notification:', error);
        });
      }

      return res.json({ 
        status: 'success', 
        message: result.message 
      });
    } catch (error) {
      console.error('Controller Error - deleteSchedule:', error);
      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: parseErrorMessage(error) 
      });
    }
  };

  toggleScheduleStatus = async (req, res) => {
    try {
      const scheduleId = parseInt(req.params.scheduleId);

      if (!scheduleId || isNaN(scheduleId)) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Invalid schedule ID' 
        });
      }

      const result = await this.service.toggleScheduleStatus(scheduleId, req.body);
      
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
      console.error('Controller Error - toggleScheduleStatus:', error);
      const errorMessage = parseErrorMessage(error);
      
      if (error.name === 'ValidationError') {
        return res.status(400).json({ 
          status: 'error', 
          message: errorMessage 
        });
      }

      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: errorMessage 
      });
    }
  };

  editSingleOccurrence = async (req, res) => {
    try {
      const scheduleId = parseInt(req.params.scheduleId);
      const date = req.params.date;

      if (!scheduleId || isNaN(scheduleId)) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Invalid schedule ID' 
        });
      }

      if (!date) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Date is required' 
        });
      }

      const result = await this.service.editSingleOccurrence(scheduleId, date, req.body);
      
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
      console.error('Controller Error - editSingleOccurrence:', error);
      const errorMessage = parseErrorMessage(error);
      
      if (error.name === 'ValidationError') {
        return res.status(400).json({ 
          status: 'error', 
          message: errorMessage 
        });
      }

      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: errorMessage 
      });
    }
  };

  deleteSingleOccurrence = async (req, res) => {
    try {
      const scheduleId = parseInt(req.params.scheduleId);
      const date = req.params.date;

      if (!scheduleId || isNaN(scheduleId)) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Invalid schedule ID' 
        });
      }

      if (!date) {
        return res.status(400).json({ 
          status: 'error', 
          message: 'Date is required' 
        });
      }

      const result = await this.service.deleteSingleOccurrence(scheduleId, date);
      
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
      console.error('Controller Error - deleteSingleOccurrence:', error);
      const errorMessage = parseErrorMessage(error);
      
      if (error.name === 'ValidationError') {
        return res.status(400).json({ 
          status: 'error', 
          message: errorMessage 
        });
      }

      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: errorMessage 
      });
    }
  };

  getLecturerOptions = async (req, res) => {
    try {
      let deptId = null;

      if (req.user?.Assistant) {
        deptId = req.user.Assistant.department_id;
      } else if (req.user) {
        const userId = req.user.user_id || req.user.id;
        const headDept = await db.Departments.findOne({ 
          where: { head_lecturer_id: userId } 
        });
        
        if (headDept) {
          deptId = headDept.department_id;
        }
      }

      const result = await this.service.getLecturerOptions(deptId);
      
      return res.json({ 
        status: 'success', 
        data: result.data 
      });
    } catch (error) {
      console.error('Controller Error - getLecturerOptions:', error);
      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: parseErrorMessage(error) 
      });
    }
  };

  getClassOptions = async (req, res) => {
    try {
      const filters = {};

      // Assistant role
      if (req.user?.Assistant) {
        const deptId = req.user.Assistant.department_id;
        if (deptId) filters.departmentId = deptId;
      }
      // Lecturer role
      else if (req.user && !req.user.Assistant && !req.user.Student) {
        const lecturerId = req.user.user_id || req.user.id;

        // Check if Head Lecturer
        const headDept = await db.Departments.findOne({ 
          where: { head_lecturer_id: lecturerId } 
        });

        if (headDept) {
          // Head Lecturer: Get all classes in department
          filters.departmentId = headDept.department_id;
          const result = await this.service.getClassOptions(filters);
          return res.json({ status: 'success', data: result.data });
        }

        // Standard Lecturer: Get own classes
        const lecturer = await db.Lecturers.findOne({ 
          where: { user_id: lecturerId } 
        });

        if (lecturer?.department_id) {
          const deptClassesRes = await this.service.getClassOptions({ 
            departmentId: lecturer.department_id 
          });
          const allDeptClasses = deptClassesRes.data || [];
          
          // Get classes assigned to this lecturer via schedules
          const assignedSchedules = await db.Schedules.findAll({
            where: { lecturer_id: lecturerId },
            attributes: ['class_id'],
            group: ['class_id']
          });
          const assignedClassIds = new Set(assignedSchedules.map(s => Number(s.class_id)));

          // Get classes assigned via ClassLecturers
          const classLecturers = await db.ClassLecturers.findAll({
            where: { 
              lecturer_id: lecturerId,
              is_active: true 
            },
            attributes: ['class_id']
          });
          classLecturers.forEach(cl => assignedClassIds.add(Number(cl.class_id)));

          // Filter: Classes where lecturer is assigned
          const finalClasses = allDeptClasses.filter(c => 
            assignedClassIds.has(Number(c.class_id))
          );

          return res.json({ status: 'success', data: finalClasses });
        } else {
          filters.lecturerId = lecturerId;
        }
      }
      // Student role
      else if (req.user?.Student) {
        filters.studentId = req.user.Student.user_id || req.user.user_id;
      }

      const result = await this.service.getClassOptions(filters);
      return res.json({ status: 'success', data: result.data });
    } catch (error) {
      console.error('Controller Error - getClassOptions:', error);
      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: parseErrorMessage(error) 
      });
    }
  };

  syncAllAttendance = async (req, res) => {
    try {
      const result = await this.service.syncAllClassesPublic();
      
      return res.json({ 
        status: 'success', 
        message: `Synced successfully: ${result.succeeded || result.total} classes updated`,
        details: {
          total: result.total,
          succeeded: result.succeeded,
          failed: result.failed
        }
      });
    } catch (error) {
      console.error('Controller Error - syncAllAttendance:', error);
      return res.status(500).json({ 
        status: 'error', 
        message: 'Internal server error', 
        error: parseErrorMessage(error) 
      });
    }
  };
}

module.exports = new ScheduleController();