const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const scheduleController = require('../controllers/scheduleController');

router.get('/', studentController.index);
router.get('/timetable', scheduleController.getStudentTimetable);

module.exports = router;