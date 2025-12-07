const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');

router.get('/', LecturerController.index);

module.exports = router;