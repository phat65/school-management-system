const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const ScheduleController = require('../controllers/scheduleController');
const CourseClassController = require('../controllers/courseClassController');
const AuthMiddleware = require('../middlewares/authMiddleware');
const roleGuard = require('../middlewares/roleguard');

router.use(AuthMiddleware);
router.use(roleGuard(['lecturer'], { allowAdmin: false }));

// --- VIEW ROUTES ---
router.get('/', LecturerController.index);
router.get('/home', LecturerController.index);
router.get('/class', LecturerController.getClass);
router.get('/attendance', LecturerController.getAttendance);
router.get('/change_password', LecturerController.getChangePassword);
router.get("/class/:classId/students", LecturerController.getClassStudents);

// --- Academic Management Pages ---
router.get('/course', CourseClassController.getCoursesPageLecturer);
router.get('/course/semester', CourseClassController.getSemestersPageLecturer);
router.get('/course/semester/class', CourseClassController.getClassesPageLecturer);
router.get('/course/semester/class/students', CourseClassController.getClassStudentsPageLecturer);

// --- API ROUTES - CHECK HEAD LECTURER STATUS ---
router.get('/api/check-head-lecturer', CourseClassController.checkHeadLecturer);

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