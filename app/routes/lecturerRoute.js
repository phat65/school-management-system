const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const ScheduleController = require('../controllers/scheduleController');
const AuthMiddleware = require('../middlewares/authMiddleware');
const roleGuard = require('../middlewares/roleguard');

router.use(AuthMiddleware);
router.use(roleGuard(['lecturer'], { allowAdmin: false }));

// VIEW ROUTES
router.get('/', LecturerController.index);
router.get('/home', LecturerController.index);
router.get('/class', LecturerController.getClass);
router.get('/attendance', LecturerController.getAttendance);
router.get('/change_password', LecturerController.getChangePassword);

// API ROUTES
router.get('/api/lecturer/classes', LecturerController.getLecturerClasses);
router.get('/api/lecturer/classes/:classId/students', LecturerController.getLecturerClassStudents);
router.get('/timetable', ScheduleController.getLecturerTimetable);

module.exports = router;