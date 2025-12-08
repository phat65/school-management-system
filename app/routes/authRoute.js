const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const userController = require('../controllers/userController');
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
router.get('/logout', (req, res) => {
    // Clear session/cookies
    req.session?.destroy();
    res.clearCookie('connect.sid');
    res.clearCookie('authToken');
    res.clearCookie('refreshToken');
    
    // Redirect to login
    res.redirect('/auth/login');
});

//user routes
router.get('/user/:id',protect,userController.getUser);
router.get('/user/:userId/roles', userController.getUserRoles);

// post routes
router.post("/login", authController.postLogin, validateLogin);
router.post("/register", validateRegister, authController.postRegister);
router.post('/resetPassMail', authController.postResetPassMail);
router.post('/resetPassNewPass', authController.postResetPassNewpass);
router.post('/refresh', authController.postRefresh); 

// put routes
router.put('/password', protect, validateChangePasswordByUser, authController.putChangePassword);
router.put('/:id/password', protect, validateChangePasswordAdmin, userController.putForceChangePassword); // change by admin

module.exports = router;
