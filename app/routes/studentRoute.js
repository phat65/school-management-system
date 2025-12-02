const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');

router.get('/', (req, res) => studentController.index(req, res));
router.get('/api/:studentId/enrollmentStudent', (req, res) => studentController.getEnrollmentsByStudent(req, res));

module.exports = router;