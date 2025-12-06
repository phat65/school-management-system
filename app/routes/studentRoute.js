const express = require('express');
const router = express.Router();
const StudentController = require('../controllers/studentController');
const protect = require('../middlewares/authMiddleware');
const onlyOwnerStudent= require('../middlewares/userurlMiddleware');

router.get('/:userId',protect,onlyOwnerStudent('userId'), StudentController.index);
router.get('/', (req, res) => StudentController.index(req, res));
router.get('/api/:studentId/enrollmentStudent', (req, res) => StudentController.getEnrollmentsByStudent(req, res));

module.exports = router;