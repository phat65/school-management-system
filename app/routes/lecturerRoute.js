const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const studentClassRoute = require('./studentClassRoute');

// GET: Dashboard
router.get('/', LecturerController.index);

// GET: Home page
router.get('/home', LecturerController.index);

// GET: Class list page
router.get('/class', LecturerController.getClass);

// GET: Attendance page
router.get('/attendance', LecturerController.getAttendance);
// Render attendance UI at new path: /lecturer/attendance/classes/:classId
router.get('/attendance/classes/:classId', LecturerController.getCheckAttendance);

//  example (/lecturer/attendance/classes/1?sessionNumber=4&scheduleId=1) need to input schedule to see exactly attendance
router.get('/classes/:classId/attendance', (req, res) => {
	return res.redirect(`/lecturer/attendance/classes/${req.params.classId}`);
});

// mount class-related routes under /lecturer/classes
router.use('/classes', studentClassRoute);

// GET: Schedule page
router.get('/schedule', LecturerController.getSchedule);

// GET: Change password page
router.get('/change_password', LecturerController.getChangePassword);

module.exports = router;