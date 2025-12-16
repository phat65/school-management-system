const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const studentClassRoute = require('./studentClassRoute');
const ScheduleController = require('../controllers/scheduleController');
const CourseClassController = require('../controllers/courseClassController');
const AuthMiddleware = require('../middlewares/authMiddleware');
const roleGuard = require('../middlewares/roleguard');

// apply authentication middleware to all lecturer routes
router.use(AuthMiddleware);
router.use(roleGuard(['lecturer'], { allowAdmin: false }));

// --- VIEW ROUTES ---
router.get('/', LecturerController.index);
router.get('/home', LecturerController.index);
router.get('/class', LecturerController.getClass);
router.get('/attendance', LecturerController.getAttendance);

// Render attendance UI at new path: /lecturer/attendance/classes/:classId
router.get('/attendance/classes/:classId', LecturerController.getCheckAttendance);

// example: /lecturer/attendance/classes/1?sessionNumber=4&scheduleId=1
router.get('/classes/:classId/attendance', (req, res) => {
	return res.redirect(`/lecturer/attendance/classes/${req.params.classId}`);
});
// Bulk update attendance API 
router.post('/attendance/bulk-update', LecturerController.bulkUpdateAttendanceApi);

// mount class-related (API) routes under /lecturer/classes
router.use('/classes', studentClassRoute);

// GET: Schedule page
router.get('/schedule', LecturerController.getSchedule);

// GET: Change password page
router.get('/change_password', LecturerController.getChangePassword);

// --- API ROUTES - MY CLASSES (Lecturer's own) ---
router.get('/api/lecturer/classes', LecturerController.getLecturerClasses);
router.get('/api/lecturer/classes/:classId/students', LecturerController.getLecturerClassStudents);

// --- API ROUTES - DEPARTMENT COURSES & CLASSES (Read-only) ---
// Lecturer can view all courses of their department
router.get('/api/courses', CourseClassController.getCourses);
router.get('/api/courses/simple', CourseClassController.getCoursesSimple);
router.get('/api/courses/:courseId', CourseClassController.getCourseById);

// Lecturer can view all classes of their department
router.get('/api/classes', CourseClassController.getClasses);
router.get('/api/classes/:classId', CourseClassController.getClassById);
router.get('/api/classes/:classId/students', CourseClassController.getClassStudents);

// View semesters
router.get('/api/semesters', CourseClassController.getSemesters);
router.get('/api/semesters/simple', CourseClassController.getSemestersSimple);
router.get('/api/semesters/active', CourseClassController.getActiveSemester);

// --- TIMETABLE ---
router.get('/timetable', ScheduleController.getLecturerTimetable);

module.exports = router;