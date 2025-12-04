const express = require('express');
const router = express.Router();
const lecturerController = require('../controllers/lecturerController');
const protect = require('../middlewares/authMiddleware');

router.get('/:userId', protect,lecturerController.index);

module.exports = router;