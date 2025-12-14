const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const studentClassRoute = require('./studentClassRoute');
const ScheduleController = require('../controllers/scheduleController');
const AuthMiddleware = require('../middlewares/authMiddleware');

// apply authentication middleware to all lecturer routes
router.use(AuthMiddleware);

// VIEW ROUTES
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

// mount class-related (API) routes under /lecturer/classes
router.use('/classes', studentClassRoute);

// GET: Schedule page
router.get('/schedule', LecturerController.getSchedule);

// GET: Change password page
router.get('/change_password', LecturerController.getChangePassword);

// API ROUTES
router.get('/api/lecturer/classes', LecturerController.getLecturerClasses);
router.get('/api/lecturer/classes/:classId/students', LecturerController.getLecturerClassStudents);
router.get('/timetable', ScheduleController.getLecturerTimetable);

module.exports = router;