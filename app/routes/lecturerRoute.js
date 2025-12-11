const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const ScheduleController = require('../controllers/scheduleController');
const AuthMiddleware = require('../middlewares/authMiddleware');

router.use(AuthMiddleware);

// VIEW ROUTES
router.get('/', LecturerController.index);
router.get('/home', LecturerController.index);
router.get('/class', LecturerController.getClass);
router.get('/attendance', LecturerController.getAttendance);
router.get('/change_password', LecturerController.getChangePassword);
router.get('/class/:classId/students', LecturerController.getLecturerClassStudents);

// API ROUTES
router.get('/api/lecturer/classes', LecturerController.getLecturerClasses);
router.get('/api/lecturer/classes/:classId/students', LecturerController.getLecturerClassStudents);
router.get('/timetable', ScheduleController.getLecturerTimetable);

module.exports = router;