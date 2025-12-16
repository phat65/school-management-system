'use strict';
const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const ScheduleController = require('../controllers/scheduleController');
const CourseClassController = require('../controllers/courseClassController');
const AuthMiddleware = require('../middlewares/authMiddleware');
const roleGuard = require('../middlewares/roleguard');

// Apply authentication and role guard to all lecturer routes
router.use(AuthMiddleware);
router.use(roleGuard(['lecturer'], { allowAdmin: false }));

// VIEW ROUTES
// Dashboard
router.get('/', LecturerController.index);
router.get('/home', LecturerController.index);

// Attendance Management
router.get('/attendance', LecturerController.getAttendance);

// Schedule/Timetable
router.get('/timetable', LecturerController.getSchedule);
router.get('/schedule', ScheduleController.getLecturerTimetable);

// Change Password
router.get('/change_password', LecturerController.getChangePassword);

// Class Students View
router.get('/class/:classId/students', LecturerController.getClassStudents);

// Academic Management Pages
router.get('/course', CourseClassController.getCoursesPageLecturer);
router.get('/course/semester', CourseClassController.getSemestersPageLecturer);
router.get('/course/semester/class', CourseClassController.getClassesPageLecturer);
router.get('/course/semester/class/students', CourseClassController.getClassStudentsPageLecturer);

// API ROUTES
// Lecturer Management APIs
router.get('/api/lecturer/classes', LecturerController.getLecturerClasses);
router.get('/api/grade-weights/:classId', LecturerController.getGradeWeights);

// Check Head Lecturer Status
router.get('/api/check-head-lecturer', CourseClassController.checkHeadLecturer);

// Course APIs (Read-only for lecturers)
router.get('/api/courses', CourseClassController.getCourses);
router.get('/api/courses/simple', CourseClassController.getCoursesSimple);
router.get('/api/courses/:courseId', CourseClassController.getCourseById);

// Class APIs (Read-only for lecturers)
router.get('/api/classes', CourseClassController.getClasses);
router.get('/api/classes/:classId', CourseClassController.getClassById);
router.get('/api/classes/:classId/students', CourseClassController.getClassStudents);

// Semester APIs (Read-only for lecturers)
router.get('/api/semesters', CourseClassController.getSemesters);
router.get('/api/semesters/simple', CourseClassController.getSemestersSimple);
router.get('/api/semesters/active', CourseClassController.getActiveSemester);
router.get('/api/semesters/:semesterId', CourseClassController.getSemesterById);

module.exports = router;