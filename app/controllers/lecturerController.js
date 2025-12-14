"use strict";
const navigation = require('../config/navigation');
const StudentClassService = require('../services/studentClassService');
const studentClassService = new StudentClassService();
const classServiceInstance = require('../services/classService');
const attendanceClassServiceInstance = require('../services/attendanceClassService');

class LecturerController {
  constructor() {
    this.classService = classServiceInstance;
    this.attendanceClassService = attendanceClassServiceInstance;
    this.getAttendance = this.getAttendance.bind(this);
    this.getTodayAttendance = this.getTodayAttendance.bind(this);
    this.getLecturerClasses = this.getLecturerClasses.bind(this);
    this.getLecturerClassStudents = this.getLecturerClassStudents.bind(this);
    this.updateAttendanceApi = this.updateAttendanceApi.bind(this);
    this.bulkUpdateAttendanceApi = this.bulkUpdateAttendanceApi.bind(this);
    this.getStudentAttendanceSummaryApi = this.getStudentAttendanceSummaryApi.bind(this);
  }

  index(req, res) {
    const lectureId = req.user ? req.user.user_id : null;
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
        id: lectureId,
      },
    });
  }

  getClass(req, res) {
    res.render('management/lecturer/classes', {
      layout: 'layouts/management',
      title: 'Class Manage',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user,
    });
  }

  async getAttendance(req, res) {
    try {
      const lecturerId = req.user ? req.user.user_id : 1;

      // get class data
      // const result = await this.attendanceClassService.getTodayClasses(lecturerId);
      const result = await this.attendanceClassService.getAllClasses(lecturerId);

      res.render('management/lecturer/attendanceClass', {
        layout: 'layouts/management',
        title: 'Attendance Manage',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user || { name: 'Lecturer', roleText: 'Lecturer' },
        classes: result.data || [],
        error: null,
        additionalCSS: ['/css/modules/management/lecturer/attendance_class.css']
      });
    } catch (error) {
      console.error('Error in getAttendance:', error.message);
      res.render('management/lecturer/attendanceClass', {
        layout: 'layouts/management',
        title: 'Attendance Manage',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user || { name: 'Lecturer', roleText: 'Lecturer' },
        classes: [],
        error: error.message,
      });
    }
  }

  getSchedule(req, res) {
    res.render('management/lecturer/timetable', {
      layout: 'layouts/management',
      pageJS: '/js/modules/common/timetable.js', 
      pageCSS: '/css/modules/management/common/_timetable.css',
      title: 'Schedule Manage',
      role: 'lecturer',
      navItems: navigation.lecturer,
      user: req.user,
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
      user: req.user,
    });
  }

  async getCheckAttendance(req, res) {
    const classId = req.params.classId;
    try {
      if (!classId) return res.status(400).send('Class ID is required');

      const classResp = await studentClassService.getClassByIdWithSchedules(classId);
      const studentsResp = await studentClassService.getStudentsByClassWithAttendance(classId);

      const classInfo = classResp && classResp.success ? classResp.data : null;
      const students = studentsResp && studentsResp.success ? studentsResp.data : [];

      const sessionSet = new Set();
      try {
        if (Array.isArray(students)) {
          students.forEach(enr => {
            const all = enr.attendance_all || [];
            if (Array.isArray(all)) {
              all.forEach(a => {
                if (a && a.session_number !== undefined && a.session_number !== null) {
                  const n = Number(a.session_number);
                  if (!Number.isNaN(n)) sessionSet.add(n);
                }
              });
            }
          });
        }
      } catch (e) {}

      const sessionOptions = Array.from(sessionSet).sort((a, b) => a - b);
      const sessionNumber = req.query.sessionNumber || '';
      const scheduleId = req.query.scheduleId || '';

      if (scheduleId && classInfo && Array.isArray(classInfo.schedules)) {
        const sid = Number(scheduleId);
        const found = classInfo.schedules.some(s => Number(s.schedule_id) === sid);
        if (!found) return res.status(400).send(`Schedule id=${scheduleId} does not belong to class id=${classId}`);
      }

      res.render('management/lecturer/attendance', {
        layout: 'layouts/management',
        title: 'Class Attendance',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        currentUserId: (req.user && (req.user.user_id || req.user.sub)) ? (req.user.user_id || req.user.sub) : null,
        classInfo,
        classId,
        students,
        sessionOptions,
        sessionNumber,
        scheduleId,
      });
    } catch (err) {
      console.error('Error in getCheckAttendance:', err);
      return res.status(500).render('errors/500', { error: err });
    }
  }

  async getLecturerClasses(req, res) {
    try {
      const lecturerId = req.user?.user_id;
      const userRole = req.user?.role;
      if (!lecturerId || userRole !== 'lecturer') return res.status(403).json({ success: false, message: 'Access denied. Lecturer only' });
      const { semester_id, class_status } = req.query;
      const options = { semester_id: semester_id ? parseInt(semester_id) : null, class_status: class_status || null };
      const result = await this.classService.getClassesByLecturer(lecturerId, options);
      return res.status(200).json(result);
    } catch (error) {
       console.error('Controller Error - getLecturerClasses:', error);
       return res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
    }
  }
  
  async getLecturerClassStudents(req, res) {
      try {
        const classId = parseInt(req.params.classId);
        const lecturerId = req.user?.user_id;
        const userRole = req.user?.role;
        if (!classId || isNaN(classId)) return res.status(400).json({ success: false, message: 'Invalid class ID' });
        if (!lecturerId || userRole !== 'lecturer') return res.status(403).json({ success: false, message: 'Access denied. Lecturer only' });
        const result = await this.classService.getStudentsInClass(classId, null, lecturerId);
        return res.status(200).json(result);
      } catch (error) {
        console.error('Controller Error - getLecturerClassStudents:', error);
        if (error.message.includes('not found') || error.message.includes('Access denied')) return res.status(404).json({ success: false, message: error.message });
        return res.status(500).json({ success: false, message: 'Internal server error', error: error.message });
      }
  }

  // API - Lấy lớp học hôm nay
  async getTodayAttendance(req, res) {
    try {
      const lecturerId = req.user ? req.user.user_id : 1;
      const result = await this.attendanceClassService.getTodayClasses(lecturerId);
      res.render('management/lecturer/todayAttendance', {
        layout: 'layouts/management',
        title: 'Today Classes',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user || { name: 'Lecturer', roleText: 'Lecturer' },
        classes: result.data || [],
        error: null,
      });
    } catch (error) {
      console.error('Error in getTodayAttendance:', error.message);
      res.render('management/lecturer/todayAttendance', {
        layout: 'layouts/management',
        title: 'Today Classes',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user || { name: 'Lecturer', roleText: 'Lecturer' },
        classes: [],
        error: error.message,
      });
    }
  }

  async updateAttendanceApi(req, res) {
    // ... (Giữ nguyên logic của bạn)
     try {
      const { attendanceId, status, notes } = req.body;
      if (!attendanceId || !status) { return res.status(400).json({ success: false, message: 'Missing required fields' }); }
      const result = await this.attendanceClassService.updateAttendance(attendanceId, status, notes);
      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async bulkUpdateAttendanceApi(req, res) {
     // ... (Giữ nguyên logic của bạn)
     try {
      const { classId, scheduleId, attendanceUpdates } = req.body;
      if (!classId || !scheduleId || !attendanceUpdates) { return res.status(400).json({ success: false, message: 'Missing required fields' }); }
      const result = await this.attendanceClassService.bulkUpdateAttendance(classId, scheduleId, attendanceUpdates);
      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async getStudentAttendanceSummaryApi(req, res) {
     // ... (Giữ nguyên logic của bạn)
     try {
      const { classId, studentId } = req.query;
      if (!classId || !studentId) { return res.status(400).json({ success: false, message: 'Missing required parameters' }); }
      const result = await this.attendanceClassService.getStudentAttendanceSummary(classId, studentId);
      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }
}

module.exports = new LecturerController();