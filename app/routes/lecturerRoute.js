const express = require('express');
const router = express.Router();
const lecturerController = require('../controllers/lecturerController');

router.get('/:userId', lecturerController.index);

module.exports = router;