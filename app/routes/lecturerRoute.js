const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');

// GET: Dashboard
router.get('/', LecturerController.index);

// GET: Home page
router.get('/home', LecturerController.index);

// GET: Class list page
router.get('/class', LecturerController.getClass);

// GET: Attendance page
router.get('/attendance', LecturerController.getAttendance);

// GET: Schedule page
router.get('/schedule', LecturerController.getSchedule);

// GET: Change password page
router.get('/change_password', LecturerController.getChangePassword);

module.exports = router;