const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');

router.get('/', LecturerController.index);
router.get('/lecturerAccount', LecturerController.getLecturers);

module.exports = router;