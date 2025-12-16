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
      if (!lecturerId) return res.render('management/lecturer/attendanceClass', { layout: 'layouts/management', title: 'Attendance', role: 'lecturer', navItems: navigation.lecturer, user: {name:'Guest'}, classes: [], error: "Login required", currentDate: new Date().toISOString().split('T')[0] });
      const dateParam = req.query.date; 
      const targetDateStr = dateParam || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
      const result = await this.attendanceClassService.getTodayClasses(lecturerId, targetDateStr);
      
      res.render('management/lecturer/attendanceClass', {
        layout: 'layouts/management',
        title: 'Attendance Manage',
        role: 'lecturer',
        navItems: navigation.lecturer,
        user: req.user,
        classes: result.data || [], 
        error: null,
        currentDate: targetDateStr,
        additionalCSS: ['/css/modules/management/lecturer/attendance_class.css']
      });
    } catch (e) { 
        console.error(e); 
        res.render('management/lecturer/attendanceClass', {
            layout:'layouts/management', 
            title:'Error', 
            role:'lecturer', 
            navItems:navigation.lecturer, 
            user:req.user, 
            classes:[], 
            error:e.message,
            currentDate: new Date().toISOString().split('T')[0]
        }); 
    }
  }

  async getCheckAttendance(req, res) {
    const classId = req.params.classId;
    const scheduleIdParam = req.query.scheduleId || '';
    let sessionNumberParam = req.query.sessionNumber || '';

    try {
      if (!classId) return res.status(400).send('Class ID is required');

      // 1. Get raw data
      const classResp = await studentClassService.getClassByIdWithSchedules(classId);
      const studentsResp = await studentClassService.getStudentsByClassWithAttendance(classId);

      const classInfo = classResp && classResp.success ? classResp.data : null;
      let students = studentsResp && studentsResp.success ? studentsResp.data : [];

      // 2. [NEW] GENERATE AVAILABLE DATES LIST
      let availableDates = [];
      if (classInfo && classInfo.schedules) {
          classInfo.schedules.forEach(sch => {
              if (!sch.is_active && sch.is_active !== 1) return;
              // Generate dates based on effective range
              const dates = this.generateDatesForSchedule(sch);
              availableDates = availableDates.concat(dates);
          });
      }
      // Sort dates ascending
      availableDates.sort((a, b) => a.dateObj - b.dateObj);

      // 3. DETERMINE CURRENT SCHEDULE ID
      // If no scheduleId in URL, select the first available date (or nearest)
      let currentScheduleId = scheduleIdParam;
      if (!currentScheduleId && availableDates.length > 0) {
          currentScheduleId = availableDates[0].scheduleId;
      }

      // 4. FILTER STUDENTS BY CURRENT SCHEDULE ID
      // if (currentScheduleId) {
      //     const targetScheduleId = Number(currentScheduleId);
      //     if (Array.isArray(students)) {
      //         students.forEach(student => {
      //             if (student.attendance_all && Array.isArray(student.attendance_all)) {
      //                 // Discard records not belonging to this schedule
      //                 student.attendance_all = student.attendance_all.filter(a => 
      //                     Number(a.schedule_id) === targetScheduleId
      //                 );
      //             }
      //         });
      //     }
      // }

      // 5. CREATE DROPDOWN OPTIONS (Based on filtered data)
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
      
      // 6. DEFAULT SESSION PROCESSING
      if (sessionNumberParam === '') {
           if (sessionOptions.length > 0) {
               sessionNumberParam = sessionOptions[sessionOptions.length - 1]; 
           } else {
               // Brand new schedule -> Default Session 1
               sessionNumberParam = 1;
           }
      }

      // 7. FILTER DISPLAY TABLE (Show only selected session)
      if (sessionNumberParam) {
          const targetSession = Number(sessionNumberParam);
          students.forEach(student => {
              if (student.attendance_all && Array.isArray(student.attendance_all)) {
                  const match = student.attendance_all.find(a => Number(a.session_number) === targetSession);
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
        sessionOptions,
        sessionNumber: sessionNumberParam,
        scheduleId: currentScheduleId, // Pass current schedule
        availableDates // Pass date list to view
      });

    } catch (err) {
      console.error('Error in getCheckAttendance:', err);
      return res.status(500).render('errors/500', { error: err });
    }
  }

  // [NEW] Helper to generate dates for a schedule
  generateDatesForSchedule(schedule) {
      const dates = [];
      const dayMap = [7, 1, 2, 3, 4, 5, 6]; // JS 0=Sun -> DB 1=Mon

      let current = new Date(schedule.effective_from);
      let end = schedule.effective_to ? new Date(schedule.effective_to) : new Date();
      
      // Cap at +3 months if null to prevent infinite loop
      if (!schedule.effective_to) end.setMonth(end.getMonth() + 3);

      const targetDay = schedule.day_of_week; 

      while (current <= end) {
          const jsDay = current.getDay();
          const dbDay = dayMap[jsDay];

          if (dbDay === targetDay) {
              const dateStr = current.toLocaleDateString('vi-VN', { weekday: 'short', day: '2-digit', month: '2-digit', year: 'numeric' });
              dates.push({
                  display: dateStr, 
                  scheduleId: schedule.schedule_id,
                  value: current.toISOString().split('T')[0],
                  dateObj: new Date(current)
              });
          }
          current.setDate(current.getDate() + 1);
      }
      return dates;
  }

  async bulkUpdateAttendanceApi(req, res) {
     try {
      const recordedBy = req.user ? (req.user.user_id || req.user.sub) : null;
      const { classId, scheduleId, attendanceUpdates, sessionNumber } = req.body;
      
      if (!classId || !scheduleId || !attendanceUpdates) { 
          return res.status(400).json({ success: false, message: 'Missing required fields' }); 
      }

      const currentSession = sessionNumber ? Number(sessionNumber) : null;

      const result = await this.attendanceClassService.bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, currentSession, recordedBy);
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