const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middlewares/authMiddleware');
const { 
    validateLogin, 
    validateChangePasswordByUser 
} = require('../middlewares/validators/authValidators');

router.get('/login', authController.getLogin);
router.get('/resetPassMail', authController.getResetPassMail);
router.get('/resetPassNewPass', authController.getResetPassNewpass);
router.get('/checkMail', authController.getCheckMail);
router.get('/reset-success', authController.getResetSuccess);
router.get('/logout', authController.getLogout);

router.post('/login', validateLogin, authController.postLogin);
router.post('/resetPassMail', authController.postResetPassMail);
router.post('/resetPassNewPass', authController.postResetPassNewpass);
router.post('/refresh', authController.postRefresh);

router.put(
    '/password',
    authMiddleware,
    validateChangePasswordByUser,
    authController.putChangePassword
);



module.exports = router;