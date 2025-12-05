const express = require('express');
const router = express.Router();
const lecturerController = require('../controllers/lecturerController');
const protect = require('../middlewares/authMiddleware');
const onlyOwnerLecturer = require('../middlewares/userurlMiddleware');

router.get('/:userId', protect, onlyOwnerLecturer('userId'),lecturerController.index);

module.exports = router;