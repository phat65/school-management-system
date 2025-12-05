const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const scheduleController = require('../controllers/scheduleController');

router.get('/', LecturerController.index);
router.get('/timetable', scheduleController.getLecturerTimetable);

module.exports = router;