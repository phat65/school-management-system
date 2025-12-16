'use strict';
const navigation = require('../config/navigation');
const ClassService = require('../services/classService');
const LecturerService = require('../services/lecturerManagementService');

class LecturerController {
  constructor() {
    this.classService = ClassService;
    this.lecturerService = LecturerService;
  }

  // View: Dashboard
  index = (req, res) => {
    const lecturerId = req.user ? req.user.user_id : null;

    res.render('management/lecturer/index', {
      layout: 'layouts/management',
      title: 'Lecturer Dashboard',
      role: 'lecturer',
      navItems: navigation.lecturer,
      currentUserId: req.user.user_id,
      user: req.user || {
        name: 'Lecturer User',
        avatar: '/images/avatar_default.png',
        roleKey: 'lecturer',
        roleText: 'Lecturer',
        id: lecturerId,
      }
    });
  };

  // View: Attendance Management
  getAttendance = (req, res) => {
    res.render('management/lecturer/attendance', {
      layout: 'layouts/management',
      title: 'Attendance Manage',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user
    });
  };

  // View: Schedule/Timetable
  getSchedule = (req, res) => {
    res.render('management/lecturer/timetable', {
      layout: 'layouts/management',
      pageJS: '/js/modules/common/timetable.js',
      pageCSS: '/css/modules/management/common/_timetable.css',
      title: 'Schedule Manage',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user
    });
  };

  // View: Change Password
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
  };

  // API: Get Lecturer's Classes
  getLecturerClasses = async (req, res) => {
    try {
      const lecturerId = req.user?.user_id;
      const userRole = req.user?.role;

      if (!lecturerId || userRole !== 'lecturer') {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Lecturer only'
        });
      }

      const { semester_id, class_status } = req.query;

      const options = {
        semester_id: semester_id ? parseInt(semester_id) : null,
        class_status: class_status || null
      };

      const result = await this.classService.getClassesByLecturer(
        lecturerId,
        options
      );

      return res.status(200).json(result);
    } catch (error) {
      console.error('Controller Error - getLecturerClasses:', error);

      return res.status(500).json({
        success: false,
        message: 'Internal server error',
        error: error.message
      });
    }
  };

  // View: Class Students with Grades
  getClassStudents = async (req, res) => {
    try {
      const classId = req.params.classId;

      if (!classId) {
        return res.render('management/lecturer/class_students', {
          layout: 'layouts/management',
          title: 'Class Students',
          role: 'lecturer',
          navItems: navigation.lecturer,
          user: req.user,
          className: 'Không xác định',
          students: [],
          weights: {},
          errorMessage: 'Class ID is required'
        });
      }

      // Get grade weights for this class
      const weights = await this.lecturerService.getGradeWeightsByClass(classId);

      // Get students with grades
      const result = await this.lecturerService.getStudentsByClassWithGrades(
        classId,
        weights
      );

      if (!result.success) {
        return res.render('management/lecturer/class_students', {
          layout: 'layouts/management',
          title: 'Class Students',
          role: 'lecturer',
          navItems: navigation.lecturer,
          user: req.user,
          className: 'Không tìm thấy lớp',
          students: [],
          weights,
          errorMessage: result.message || 'Lớp không tồn tại hoặc không có dữ liệu.'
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
        weights,
        errorMessage: null
      });

    } catch (error) {
      console.error('Controller Error - getClassStudents:', error);

      return res.render('management/lecturer/class_students', {
        layout: 'layouts/management',
        title: 'Class Students',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        className: 'Không xác định',
        students: [],
        weights: {},
        errorMessage: 'Lỗi khi tải danh sách sinh viên.'
      });
    }
  };

  // API: Get Grade Weights by Class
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
        error: error.message
      });
    }
  };
}

module.exports = new LecturerController();