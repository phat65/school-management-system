const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');

// auth routes
router.get('/login', authController.getLogin);
router.get('/resetPass', authController.getReset);
router.get('/checkMail', authController.getCheckMail);
router.get('/changePass', authController.getChangePass);

module.exports = router;
