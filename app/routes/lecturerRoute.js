const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const AuthMiddleware = require('../middlewares/authMiddleware');

router.use(AuthMiddleware);

// VIEW ROUTES
router.get('/', LecturerController.index);
router.get('/home', LecturerController.index);
router.get('/class', LecturerController.getClass);
router.get('/attendance', LecturerController.getAttendance);
router.get('/schedule', LecturerController.getSchedule);
router.get('/change_password', LecturerController.getChangePassword);

// API ROUTES
router.get('/api/lecturer/classes', LecturerController.getLecturerClasses);
router.get('/api/lecturer/classes/:classId/students', LecturerController.getLecturerClassStudents);

module.exports = router;