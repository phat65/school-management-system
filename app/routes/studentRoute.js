const express = require('express');
const router = express.Router();
const StudentController = require('../controllers/studentController');

router.get('/', (req, res) => StudentController.index(req, res));
router.get('/api/:studentId/enrollmentStudent', (req, res) => StudentController.getEnrollmentsByStudent(req, res));
router.get('/studentAccount', StudentController.getStudents);

module.exports = router;