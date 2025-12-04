const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const protect = require('../middlewares/authMiddleware');

router.get('/:studentCode',protect, studentController.index);

module.exports = router;