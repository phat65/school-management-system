const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// auth routes
router.get('/login', authController.getLogin);
router.get('/reset', authController.getReset);
router.get('/check-mail', authController.getCheckMail);
router.get('/change-pass', authController.getChangePass);

module.exports = router;
