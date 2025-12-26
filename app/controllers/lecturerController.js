"use strict";
const navigation = require('../config/navigation');
const StudentClassService = require('../services/studentClassService');
const AttendanceClassService = require('../services/attendanceClassService');
const ClassService = require('../services/classService');
const LecturerService = require('../services/lecturerManagementService');
const { parseErrorMessage } = require('../utils/errorHelper');

class LecturerController {
  constructor() {
    this.studentClassService = StudentClassService;
    this.attendanceClassService = AttendanceClassService;
    this.classService = ClassService;
    this.lecturerService = LecturerService;
  }
  
  // ===== VIEW METHODS =====
  
  index = (req, res) => {
    try {
      const lecturerId = req.user?.user_id || null;
      
      res.render('management/lecturer/index', {
        layout: 'layouts/management',
        title: 'Lecturer Dashboard',
        role: 'lecturer',
        navItems: navigation.lecturer,
        currentUserId: lecturerId,
        user: req.user || {
          name: 'Lecturer User',
          avatar: '/images/avatar_default.png',
          roleKey: 'lecturer',
          roleText: 'Lecturer',
          id: lecturerId
        }
      });
    } catch (error) {
      console.error('Controller Error - index:', error);
      res.status(500).send(parseErrorMessage(error));
    }
  }

  getClass = (req, res) => {
    res.render('management/lecturer/classes', {
      layout: 'layouts/management',
      title: 'Class Management',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user
    });
  }

  getAttendance = async (req, res) => {
    try {
      const lecturerId = req.user?.user_id ? Number(req.user.user_id) : null;
      
      if (!lecturerId) {
        return res.status(403).json({
          success: false,
          message: 'Lecturer information not found'
        });
      }

      const dateParam = req.query.date;
      const targetDateStr = dateParam || new Date().toLocaleDateString('en-CA', { 
        timeZone: 'Asia/Ho_Chi_Minh' 
      });
      
      const result = await this.attendanceClassService.getTodayClasses(lecturerId, targetDateStr);
      
      res.render('management/lecturer/attendanceClass', {
        layout: 'layouts/management',
        title: 'Attendance Management',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        classes: result.data || [],
        error: null,
        currentDate: targetDateStr,
        pageCSS: '/css/modules/management/lecturer/attendance_class.css'
      });
    } catch (error) {
      console.error('Controller Error - getAttendance:', error);
      
      res.render('management/lecturer/attendanceClass', {
        layout: 'layouts/management',
        title: 'Attendance Management - Error',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        classes: [],
        error: parseErrorMessage(error),
        currentDate: new Date().toISOString().split('T')[0],
        pageCSS: '/css/modules/management/lecturer/attendance_class.css'
      });
    }
  }

  getCheckAttendance = async (req, res) => {
    try {
      const classId = req.params.classId;
      let scheduleId = req.query.scheduleId;
      const attendanceDate = req.query.date || new Date().toISOString().split('T')[0];
      const lecturerId = req.user?.user_id;
      
      if (!classId) {
        return res.status(400).send('Class ID is required');
      }

      if (!lecturerId) {
        return res.status(403).send('Access denied: Lecturer ID not found');
      }

      // If no scheduleId provided, try to get the appropriate schedule for today
      if (!scheduleId || scheduleId === 'undefined' || scheduleId === 'null') {
        const classInfo = await this.attendanceClassService.getClassByIdWithSchedules(classId);
        const targetDate = new Date(attendanceDate);
        const jsDay = targetDate.getDay();
        const dayOfWeek = jsDay === 0 ? 7 : jsDay;
        
        // Find schedule for this day assigned to this lecturer
        const matchingSchedule = (classInfo?.schedule || []).find(s => 
          s.day_of_week === dayOfWeek && s.lecturer_id == lecturerId
        );
        
        if (!matchingSchedule) {
          return res.status(400).send(`No schedule found for this date or you are not assigned to teach this class on this day`);
        }
        
        scheduleId = matchingSchedule.schedule_id;
      }
      
      const result = await this.attendanceClassService.getClassAttendanceDetail(
        classId,
        scheduleId,
        attendanceDate,
        lecturerId
      );

      res.render('management/lecturer/attendance', {
        layout: 'layouts/management',
        title: 'Class Attendance',
        pageCSS: '/css/modules/management/lecturer/attendance.css',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        currentUserId: req.user?.user_id || req.user?.sub || null,
        classInfo: result.classInfo,
        classId,
        students: result.students,
        sessionNumber: result.sessionNumber,
        scheduleId: result.scheduleId,
        attendanceDate: result.attendanceDate
      });
    } catch (error) {
      console.error('Controller Error - getCheckAttendance:', error);
      
      return res.status(500).render('management/lecturer/attendance', { 
        layout: 'layouts/management',
        title: 'Class Attendance - Error',
        pageCSS: '/css/modules/management/lecturer/attendance.css',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        currentUserId: req.user?.user_id || req.user?.sub || null,
        classInfo: null,
        classId: req.params.classId,
        students: [],
        sessionNumber: null,
        scheduleId: null,
        attendanceDate: null,
        errorMessage: parseErrorMessage(error)
      });
    }
  }
  
  getChangePassword = (req, res) => {
    res.render('components/change_password', {
      layout: 'layouts/management',
      title: 'Change Password',
      pageJS: '/js/components/change_password.js',
      pageCSS: '/css/modules/auth/change_password.css',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user
    });
  }
  
  getClassStudents = async (req, res) => {
    try {
      const classId = req.params.classId;
      
      if (!classId) {
        return res.status(400).json({
          success: false,
          message: 'Class ID is required'
        });
      }

      const weights = await this.lecturerService.getGradeWeightsByClass(classId);
      const result = await this.lecturerService.getStudentsByClassWithGrades(classId, weights);
      
      if (!result.success) {
        return res.render('management/lecturer/class_students', {
          layout: 'layouts/management',
          title: 'Class Students - Error',
          role: 'lecturer',
          navItems: navigation.lecturer,
          user: req.user,
          className: 'Error loading class',
          courseCode: '',
          semesterName: '',
          students: [],
          weights: weights || {},
          errorMessage: result.message || 'Failed to load class information'
        });
      }

      return res.render('management/lecturer/class_students', {
        layout: 'layouts/management',
        title: `Students - ${result.class.class_name}`,
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        className: result.class.class_name,
        courseCode: result.class.course_code,
        semesterName: result.class.semester_name,
        students: result.students,
        weights: weights,
        errorMessage: null
      });
    } catch (error) {
      console.error('Controller Error - getClassStudents:', error);
      return res.render('management/lecturer/class_students', {
        layout: 'layouts/management',
        title: 'Class Students - Error',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        className: 'Error',
        courseCode: '',
        semesterName: '',
        students: [],
        weights: {},
        errorMessage: parseErrorMessage(error)
      });
    }
  }

  // ===== API METHODS =====
  
  bulkUpdateAttendanceApi = async (req, res) => {
    try {
      const recordedBy = req.user?.user_id || req.user?.sub || null;
      const { classId, scheduleId, attendanceDate, attendanceUpdates, sessionNumber } = req.body;
      
      if (!classId || !scheduleId || !attendanceUpdates) {
        return res.status(400).json({
          success: false,
          message: 'Missing required fields: classId, scheduleId, and attendanceUpdates are required'
        });
      }

      if (!Array.isArray(attendanceUpdates) || attendanceUpdates.length === 0) {
        return res.status(400).json({
          success: false,
          message: 'attendanceUpdates must be a non-empty array'
        });
      }

      const currentSession = sessionNumber ? Number(sessionNumber) : null;
      const targetDate = attendanceDate || new Date().toISOString().split('T')[0];
      
      const result = await this.attendanceClassService.bulkUpdateAttendance(
        classId,
        scheduleId,
        targetDate,
        attendanceUpdates,
        currentSession,
        recordedBy
      );
      
      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - bulkUpdateAttendanceApi:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  }

  recalculateAttendanceRates = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);
      
      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const result = await this.attendanceClassService.recalculateClassAttendanceRates(classId);
      
      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - recalculateAttendanceRates:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  }

  getLecturerClasses = async (req, res) => {
    try {
      const lecturerId = req.user?.user_id;
      const userRole = req.user?.role;
      
      if (!lecturerId || userRole !== 'lecturer') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Only lecturers can access this resource'
        });
      }

      const { semester_id, class_status } = req.query;
      const options = {
        semester_id: semester_id ? parseInt(semester_id) : null,
        class_status: class_status || null
      };

      // Check if the lecturer is a head lecturer
      const { Departments } = require('../models');
      const departmentId = req.user?.Lecturer?.department_id;
      let isHeadLecturer = false;
      
      if (departmentId) {
        const department = await Departments.findOne({
          where: { 
            department_id: departmentId,
            head_lecturer_id: lecturerId
          }
        });
        isHeadLecturer = !!department;
      }

      // If not head lecturer, only show classes where they are primary lecturer
      if (!isHeadLecturer) {
        options.is_primary = true;
      }

      const result = await this.classService.getClassesByLecturer(lecturerId, options);
      
      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getLecturerClasses:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  }

  getGradeWeights = async (req, res) => {
    try {
      const classId = parseInt(req.params.classId);
      
      if (!classId || isNaN(classId)) {
        return res.status(400).json({
          success: false,
          message: 'Invalid class ID'
        });
      }

      const weights = await this.lecturerService.getGradeWeightsByClass(classId);
      
      return res.status(200).json({
        success: true,
        data: weights
      });
    } catch (error) {
      console.error('Controller Error - getGradeWeights:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: parseErrorMessage(error)
      });
    }
  }
}

module.exports = new LecturerController();