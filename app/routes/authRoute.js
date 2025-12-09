const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const userClassController = require('../controllers/userClassController');
const { validateRegister, validateLogin } = require('../middlewares/validators/authValidators');
const protect = require('../middlewares/authMiddleware');
const { validateChangePasswordByUser } = require('../middlewares/validators/authValidators');
const { validateChangePasswordAdmin } = require('../middlewares/validators/authValidators');
const authService = require('../services/authService');

// auth routes
router.get('/login', authController.getLogin);
router.get('/register', authController.getRegister);
router.get('/resetPassMail', authController.getResetPassMail);
router.get('/resetPassNewPass', authController.getResetPassNewpass);
router.get('/checkMail', authController.getCheckMail);
router.get('/reset-success', authController.getResetSuccess);

// ========== LOGOUT (hoàn thiện) ==========
router.get('/logout', async (req, res) => {
    try {
        // 1. Lấy refresh token từ cookie để revoke trong DB
        const refreshToken = req.cookies?.refresh_token;
        if (refreshToken) {
            try {
                await authService.logout(refreshToken);
            } catch (err) {
                console.error('Failed to revoke refresh token:', err.message);
                // Vẫn tiếp tục logout dù revoke thất bại
            }
        }

        // 2. Clear tất cả cookies liên quan đến auth
        res.clearCookie('access_token', { path: '/' });
        res.clearCookie('refresh_token', { path: '/auth' });
        res.clearCookie('connect.sid');
        
        // 3. Destroy session nếu có
        if (req.session) {
            req.session.destroy((err) => {
                if (err) console.error('Session destroy error:', err);
            });
        }

        // 4. Redirect về login
        res.redirect('/auth/login');
    } catch (error) {
        console.error('Logout error:', error);
        // Vẫn redirect về login dù có lỗi
        res.redirect('/auth/login');
    }
});

// user routes
router.get('/user/:id', protect, userClassController.getUser);
router.get('/user/:userId/roles', userClassController.getUserRoles);

// post routes
router.post("/login", validateLogin, authController.postLogin);
router.post("/register", validateRegister, authController.postRegister);
router.post('/resetPassMail', authController.postResetPassMail);
router.post('/resetPassNewPass', authController.postResetPassNewpass);
router.post('/refresh', authController.postRefresh);

// put routes
router.put('/password', protect, validateChangePasswordByUser, authController.putChangePassword);
router.put('/:id/password', protect, validateChangePasswordAdmin, userClassController.putForceChangePassword);

module.exports = router;
