const express = require('express');
const router = express.Router();
const lecturerController = require('../controllers/lecturerController');
const scheduleController = require('../controllers/scheduleController');

router.get('/', lecturerController.index);
router.get('/timetable', scheduleController.getLecturerTimetable);

module.exports = router;