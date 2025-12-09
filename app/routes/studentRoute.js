const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const authMiddleware = require('../middlewares/authMiddleware');

// Apply authentication middleware to all student routes
router.use(authMiddleware);

router.get('/', studentController.index);
router.get('/home', studentController.index);
router.get('/timetable', studentController.getTimetable);
router.get('/results', studentController.getResults);
router.get('/change_password', studentController.getChangePassword);

router.get('/api/profile', studentController.getProfile);
router.get('/api/:studentId/enrollmentStudent', studentController.getEnrollmentsByStudent);
router.get('/api/student/classes', studentController.getStudentClasses);

module.exports = router;