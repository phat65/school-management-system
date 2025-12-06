const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const userClassController = require('../controllers/userClassController');
const { validateRegister, validateLogin } = require('../middlewares/validators/authValidators');
const protect = require('../middlewares/authMiddleware');
const { validateChangePasswordByUser } = require('../middlewares/validators/authValidators');
const { validateChangePasswordAdmin } = require('../middlewares/validators/authValidators');

// auth routes
router.get('/login', authController.getLogin);
router.get('/register', authController.getRegister);
router.get('/resetPassMail', authController.getResetPassMail);
router.get('/resetPassNewPass', authController.getResetPassNewpass);
router.get('/checkMail', authController.getCheckMail);
router.get('/reset-success', authController.getResetSuccess);


//user routes
router.get('/user/:id',protect,userClassController.getUser);
router.get('/user/:userId/roles', userClassController.getUserRoles);

// post routes
router.post("/login", validateLogin,authController.postLogin);
router.post("/register", validateRegister, authController.postRegister);
router.post('/resetPassMail', authController.postResetPassMail);
router.post('/resetPassNewPass', authController.postResetPassNewpass);
router.post('/refresh', authController.postRefresh); 

// put routes
router.put('/password', protect, validateChangePasswordByUser, authController.putChangePassword);
router.put('/:id/password', protect, validateChangePasswordAdmin, userClassController.putForceChangePassword); // change by admin

module.exports = router;
