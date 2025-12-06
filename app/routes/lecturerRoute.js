const express = require('express');
const router = express.Router();
const LecturerController = require('../controllers/lecturerController');
const protect = require('../middlewares/authMiddleware');
const onlyOwnerLecturer = require('../middlewares/userurlMiddleware');

router.get('/:userId', protect, onlyOwnerLecturer('userId'),LecturerController.index);
router.get('/', LecturerController.index);

module.exports = router;