const express = require('express');
const router = express.Router();
const StudentController = require('../controllers/studentController');
const ScheduleController = require('../controllers/scheduleController');
const AuthMiddleware = require('../middlewares/authMiddleware');
const selfOnly = require('../middlewares/userurlMiddleware');
const roleGuard = require('../middlewares/roleguard');  

router.use(AuthMiddleware);
router.use(roleGuard(['student'], { allowAdmin: false }));

router.get('/', StudentController.index);
router.get('/home', StudentController.index);
router.get('/timetable', StudentController.getTimetable);
router.get('/results', StudentController.getResults);
router.get('/change_password', StudentController.getChangePassword);

router.get('/api/profile', StudentController.getProfile);
router.get('/api/:studentId/enrollmentStudent', selfOnly({ paramKey: 'studentId' }),StudentController.getEnrollmentsByStudent);
router.get('/api/student/classes', StudentController.getStudentClasses);

router.get('/timetable', ScheduleController.getStudentTimetable);

module.exports = router;