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
    
    // Bind methods
    this.getAttendance = this.getAttendance.bind(this);
    this.getCheckAttendance = this.getCheckAttendance.bind(this);
    this.bulkUpdateAttendanceApi = this.bulkUpdateAttendanceApi.bind(this);
    this.getLecturerClasses = this.getLecturerClasses.bind(this);
    this.getLecturerClassStudents = this.getLecturerClassStudents.bind(this);
    this.updateAttendanceApi = this.updateAttendanceApi.bind(this);
    this.getStudentAttendanceSummaryApi = this.getStudentAttendanceSummaryApi.bind(this);
    this.getTodayAttendance = this.getTodayAttendance.bind(this);
    this.index = this.index.bind(this);
    this.getClass = this.getClass.bind(this);
    this.getSchedule = this.getSchedule.bind(this);
    this.getChangePassword = this.getChangePassword.bind(this);
  }

  index(req, res) {
    const lectureId = req.user ? req.user.user_id : null;
    res.render('management/lecturer/index', {
      layout: 'layouts/management',
      title: 'Lecturer Dashboard',
      role: 'lecturer',
      navItems: navigation.lecturer,
      currentUserId: req.user.user_id,
      user: req.user || { name: 'Lecturer', roleText: 'Lecturer', id: lectureId }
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
        const lecturerId = req.user ? Number(req.user.user_id) : null;
        if (!lecturerId) return res.render('management/lecturer/attendanceClass', { layout: 'layouts/management', title: 'Attendance', role: 'lecturer', navItems: navigation.lecturer, user: {name:'Guest'}, classes: [], error: "Login required" });
        
        const result = await this.attendanceClassService.getTodayClasses(lecturerId);
        
        res.render('management/lecturer/attendanceClass', {
          layout: 'layouts/management',
          title: 'Attendance Manage',
          role: 'lecturer',
          navItems: navigation.lecturer,
          user: req.user,
          classes: result.data || [], 
          error: null,
          additionalCSS: ['/css/modules/management/lecturer/attendance_class.css']
        });
      } catch (e) { console.error(e); res.render('management/lecturer/attendanceClass', {layout:'layouts/management', title:'Error', role:'lecturer', navItems:navigation.lecturer, user:req.user, classes:[], error:e.message}); }
  }


  async getCheckAttendance(req, res) {
    const classId = req.params.classId;
    const scheduleIdParam = req.query.scheduleId || '';
    let sessionNumberParam = req.query.sessionNumber || '';

    try {
      if (!classId) return res.status(400).send('Class ID is required');

      // 1. get data
      const classResp = await studentClassService.getClassByIdWithSchedules(classId);
      const studentsResp = await studentClassService.getStudentsByClassWithAttendance(classId);

      const classInfo = classResp && classResp.success ? classResp.data : null;
      let students = studentsResp && studentsResp.success ? studentsResp.data : [];

      // 2. FILTER DATA BY SCHEDULE ID BEFORE CREATING DROPDOWN
      if (scheduleIdParam) {
          const targetScheduleId = Number(scheduleIdParam);
          if (Array.isArray(students)) {
              students.forEach(student => {
                  if (student.attendance_all && Array.isArray(student.attendance_all)) {
                      // Discard all records that are not part of this schedule.
                      student.attendance_all = student.attendance_all.filter(a => 
                          Number(a.schedule_id) === targetScheduleId
                      );
                  }
              });
          }
      }

      // 3. DROPDOWN (At this point, the data is clean; if a new schedule is being used, the sessionSet will be empty)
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
      
      // 4. DEFAULT PROCESSING (If you haven't selected a session yet)
      if (sessionNumberParam === '') {
           if (sessionOptions.length > 0) {
               // There is old data -> Select the most recent session
               sessionNumberParam = sessionOptions[sessionOptions.length - 1]; 
           } else {
               // No data available (Brand new schedule) -> Default is Session 1
               sessionNumberParam = 1;
           }
      }

      // 5. FILTER DISPLAY ON THE SCHEDULE (Only show the status of the currently selected session)
      if (sessionNumberParam) {
          const targetSession = Number(sessionNumberParam);
          students.forEach(student => {
              if (student.attendance_all && Array.isArray(student.attendance_all)) {
                  // Find the matching session record.
                  const match = student.attendance_all.find(a => Number(a.session_number) === targetSession);
                  //If found -> Show previous state. Not found -> Empty (Interface will default to Present)
                  student.attendance_all = match ? [match] : [];
              }
          });
      }

      // Render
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
        sessionOptions, // Đã sạch sẽ
        sessionNumber: sessionNumberParam,
        scheduleId: scheduleIdParam,
      });

    } catch (err) {
      console.error('Error in getCheckAttendance:', err);
      return res.status(500).render('errors/500', { error: err });
    }
  }

 
  // Attendance API (Receives session number)
  async bulkUpdateAttendanceApi(req, res) {
     try {
      const { classId, scheduleId, attendanceUpdates, sessionNumber } = req.body;
      
      if (!classId || !scheduleId || !attendanceUpdates) { 
          return res.status(400).json({ success: false, message: 'Missing required fields' }); 
      }

      // If the Frontend doesn't send sessionNumber, the default is 1 (for the first time it's created).
      const currentSession = sessionNumber ? Number(sessionNumber) : 1;

      const result = await this.attendanceClassService.bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, currentSession);
      return res.status(200).json(result);
    } catch (error) {
      return res.status(500).json({ success: false, message: error.message });
    }
  }

  async getLecturerClasses(req, res) {  return res.json({success:true}); }
  async getLecturerClassStudents(req, res) { return res.json({success:true}); }
  async updateAttendanceApi(req, res) {  return res.json({success:true}); }
  async getStudentAttendanceSummaryApi(req, res) {  return res.json({success:true}); }
  async getTodayAttendance(req, res) { }
  async getSchedule(req, res) { res.render('management/lecturer/timetable', {layout:'layouts/management', role:'lecturer', navItems:navigation.lecturer, user:req.user}); }
  async getChangePassword(req, res) { res.render('components/change_password', {layout:'layouts/management', role:'lecturer', navItems:navigation.lecturer, user:req.user}); }
}

module.exports = new LecturerController();