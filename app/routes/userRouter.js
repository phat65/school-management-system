const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');

// route: /dashboard
router.get('/dashboard', userController.getDashboard);

module.exports = router;
