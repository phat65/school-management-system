'use strict';
const navigation = require('../config/navigation');
const ClassService = require('../services/classService');
const LecturerService = require('../services/lecturerManagementService');

class LecturerController {
  constructor() {
    this.classService = ClassService;
  }

  index = (req, res) => {
    const lectureId = req.user ? req.user.user_id : null; 

    res.render('management/lecturer/index', {
      layout: 'layouts/management',
      title: 'Lecturer Dashboard',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user || {
        name: 'Lecturer User',
        avatar: '/images/avatar_default.png',
        roleKey: 'lecturer',
        roleText: 'Lecturer',
        id: lectureId,
      }
    });
  }

  getClass = (req, res) => {
    res.render('management/lecturer/classes', {
      layout: 'layouts/management',
      title: 'Class Manage',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user
    });
  }

  getAttendance = (req, res) => {
    res.render('management/lecturer/attendance', {
      layout: 'layouts/management',
      title: 'Attendance Manage',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user
    });
  }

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
  }

  getChangePassword(req, res) {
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

    index = (req, res) => {
      const lectureId = req.user ? req.user.user_id : null; 

      res.render('management/lecturer/index', {
        layout: 'layouts/management',
        title: 'Lecturer Dashboard',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user || {
          name: 'Lecturer User',
          avatar: '/images/avatar_default.png',
          roleKey: 'lecturer',
          roleText: 'Lecturer',
          id: lectureId,
        }
      });
    }

    async getClass(req, res) {
      try {
          if (!req.user || !req.user.Lecturer) {
              throw new Error("Lecturer profile not found");
          }

          const lecturerId = req.user.Lecturer.user_id;

          const result = await LecturerService.getLecturerClasses(lecturerId);
          const classes = Array.isArray(result?.data) ? result.data : [];

          return res.render('management/lecturer/classes', {
              title: "Danh sách lớp",
              classes,
              error: null, 
              layout: 'layouts/management',
              navItems: navigation.lecturer,
              user: req.user
          });

      } catch (error) {
          console.error("Error loading lecturer classes:", error);
          return res.render('management/lecturer/classes', {
              title: "Danh sách lớp",
              classes: [],
              error: "Lỗi server", 
              layout: 'layouts/management',
              navItems: navigation.lecturer,
              user: req.user
          });
      }
  }

    getAttendance = (req, res) => {
      res.render('management/lecturer/attendance', {
        layout: 'layouts/management',
        title: 'Attendance Manage',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user
      });
    }

    getSchedule = (req, res) => {
      res.render('management/lecturer/timetable', {
        layout: 'layouts/management',
        title: 'Schedule Manage',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user
      });
    }

    getChangePassword(req, res) {
          res.render('components/change_password', {
              layout: 'layouts/management',
              title: 'Change Password',
              pageJS: '/js/components/change_password.js',
              PageCSS: '/css/modules/auth/change_password.css',
              role: 'lecturer',
              navItems: navigation.lecturer,
              user: req.user
          });
      }

    async getLecturerClasses(req, res) {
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
    }

  async getClassStudents(req, res) {
      try {
          const classId = req.params.classId;

          const result = await LecturerService.getStudentsByClassWithGrades(classId);

          if (!result.success) {
              return res.render("management/lecturer/class_students", {
                  layout: "layouts/management",
                  navItems: navigation.lecturer,
                  user: req.user,

                  className: "Không tìm thấy lớp",
                  students: [],
                  errorMessage: "Lớp không tồn tại hoặc không có dữ liệu."
              });
          }

          return res.render("management/lecturer/class_students", {
              layout: "layouts/management",
              navItems: navigation.lecturer,
              user: req.user,

              className: result.class.class_name,   
              students: result.students,            
              errorMessage: null
          });

      } catch (error) {
          console.error("Controller Error - getClassStudents:", error);

          return res.render("management/lecturer/class_students", {
              layout: "layouts/management",
              navItems: navigation.lecturer,
              user: req.user,

              className: "Không xác định",
              students: [],
              errorMessage: "Lỗi khi tải danh sách sinh viên."
          });
      }
  }
}

  module.exports = new LecturerController();