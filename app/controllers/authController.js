const authService = require('../services/authService');
const userRepository = require('../repositories/userRepository');
const {
    UnauthorizedError,
    ValidationError,
    NotFoundError,
} = require('../errors');

class AuthController {
    constructor(authService, userRepository) {
        this.authService = authService;
        this.userRepository = userRepository;
    }

    // View pages
    getLogin = (req, res) => {
        res.render('auth/login', {
            layout: 'layouts/auth',
            title: 'Login',
            pageCSS: '/css/modules/auth/login.css',
            pageJS: '/js/components/fa-eye.js',
        });
    };

    getResetPassMail = (req, res) => {
        res.render('auth/resetPassMail', {
            layout: 'layouts/auth',
            title: 'Reset Password',
            pageCSS: '/css/modules/auth/resetPassMail.css',
            pageJS: '/js/components/fa-eye.js',
        });
    };

    getResetPassNewpass = (req, res) => {
        const { email } = req.query;
        if (!email) return res.redirect('/auth/resetPassMail');

        res.render('auth/resetPassNewPass', {
            layout: 'layouts/auth',
            title: 'Reset Password',
            pageCSS: '/css/modules/auth/resetPassNewPass.css',
            pageJS: '/js/components/fa-eye.js',
            email,
        });
    };

    getCheckMail = (req, res) => {
        res.render('auth/checkMail', {
            layout: 'layouts/auth',
            title: 'Check Mail',
            pageCSS: '/css/modules/auth/checkMail.css',
        });
    };

    getResetSuccess = (req, res) => {
        res.render('auth/reset-success', {
            layout: 'layouts/auth',
            title: 'Password Changed Successfully',
            pageCSS: '/css/modules/auth/reset-success.css',
        });
    };

    // Authentication
    postLogin = async (req, res) => {
        try {
            const { identifier, password } = req.body;
            if (!identifier || !password) {
                return res.render('auth/login', {
                    layout: 'layouts/auth',
                    title: 'Login',
                    pageCSS: '/css/modules/auth/login.css',
                    pageJS: '/js/components/fa-eye.js',
                    error: 'Email/Username and password are required',
                    identifier,
                });
            }

            const uaString = req.useragent?.source || req.headers['user-agent'] || null;
            const ip = req.ip || req.connection.remoteAddress || null;

            const { accessToken, refreshToken, user } = await this.authService.login({
                identifier,
                password,
                ua: uaString,
                ip,
            });

            res.cookie('refresh_token', refreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/auth',
                maxAge: 14 * 24 * 60 * 60 * 1000,
            });

            res.cookie('access_token', accessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/',
                maxAge: 60 * 60 * 1000,
            });

            const { roles = [] } = user;

            if (roles.includes('admin')) return res.redirect('/admin');
            if (roles.includes('assistant')) return res.redirect('/assistant');
            if (roles.includes('lecturer')) return res.redirect('/lecturer');
            if (roles.includes('student')) return res.redirect('/student');
            return res.redirect('/');
        } catch (error) {
            console.error('Login error:', error);
            return res.render('auth/login', {
                layout: 'layouts/auth',
                title: 'Login',
                pageCSS: '/css/modules/auth/login.css',
                pageJS: '/js/components/fa-eye.js',
                error: error.message || 'Login failed. Please try again.',
                identifier: req.body.identifier,
            });
        }
    };
    

    getLogout = async (req, res) => {
        try {
            const refreshToken = req.cookies?.refresh_token;
            if (refreshToken) {
                try {
                    await this.authService.logout(refreshToken);
                } catch (err) {
                    console.error('Failed to revoke refresh token:', err);
                }
            }

            res.clearCookie('access_token', { path: '/' });
            res.clearCookie('refresh_token', { path: '/auth' });
            res.clearCookie('connect.sid');

            if (req.session) {
                req.session.destroy((err) => {
                    if (err) console.error('Session destroy error:', err);
                });
            }

            return res.redirect('/auth/login');
        } catch (error) {
            console.error('Logout error:', error);
            res.clearCookie('access_token', { path: '/' });
            res.clearCookie('refresh_token', { path: '/auth' });
            res.clearCookie('connect.sid');
            return res.redirect('/auth/login');
        }
    };

    postResetPassMail = async (req, res) => {
        try {
            const { email } = req.body;
            if (!email) {
                return res.render('auth/resetPassMail', {
                    layout: 'layouts/auth',
                    title: 'Reset Password',
                    pageCSS: '/css/modules/auth/resetPassMail.css',
                    pageJS: '/js/components/fa-eye.js',
                    error: 'Email is required',
                });
            }

            const user = await this.userRepository.findByEmail(email);
            if (!user) {
                return res.render('auth/resetPassMail', {
                    layout: 'layouts/auth',
                    title: 'Reset Password',
                    pageCSS: '/css/modules/auth/resetPassMail.css',
                    pageJS: '/js/components/fa-eye.js',
                    error: 'Email not found',
                    email,
                });
            }

            if (!user.is_active || user.is_deleted) {
                return res.render('auth/resetPassMail', {
                    layout: 'layouts/auth',
                    title: 'Reset Password',
                    pageCSS: '/css/modules/auth/resetPassMail.css',
                    pageJS: '/js/components/fa-eye.js',
                    error: 'Account is inactive or deleted',
                    email,
                });
            }

            return res.redirect(`/auth/resetPassNewPass?email=${encodeURIComponent(email)}`);
        } catch (error) {
            console.error('Reset password mail error:', error);
            return res.render('auth/resetPassMail', {
                layout: 'layouts/auth',
                title: 'Reset Password',
                pageCSS: '/css/modules/auth/resetPassMail.css',
                pageJS: '/css/modules/auth/resetPassMail.css',
                error: 'An error occurred. Please try again.',
                email: req.body.email,
            });
        }
    };

    postResetPassNewpass = async (req, res) => {
        try {
            const { email, newPassword, confirmPassword } = req.body;

            if (!email || !newPassword) {
                return res.render('auth/resetPassNewPass', {
                    layout: 'layouts/auth',
                    title: 'Reset Password',
                    pageCSS: '/css/modules/auth/resetPassNewPass.css',
                    pageJS: '/js/components/fa-eye.js',
                    email,
                    error: 'All fields are required',
                });
            }

            if (confirmPassword && newPassword !== confirmPassword) {
                return res.render('auth/resetPassNewPass', {
                    layout: 'layouts/auth',
                    title: 'Reset Password',
                    pageCSS: '/css/modules/auth/resetPassNewPass.css',
                    pageJS: '/js/components/fa-eye.js',
                    email,
                    error: 'Passwords do not match',
                });
            }

            await this.authService.resetPasswordByEmail({ email, newPassword });
            return res.redirect('/auth/reset-success');
        } catch (error) {
            console.error('Reset password error:', error);
            return res.render('auth/resetPassNewPass', {
                layout: 'layouts/auth',
                title: 'Reset Password',
                pageCSS: '/css/modules/auth/resetPassNewPass.css',
                pageJS: '/js/components/fa-eye.js',
                email: req.body.email,
                error: error.message || 'Password reset failed. Please try again.',
            });
        }
    };

    postRefresh = async (req, res) => {
        try {
            const refreshToken = req.cookies?.refresh_token;
            if (!refreshToken) {
                return res.status(401).json({ success: false, message: 'Refresh token not found' });
            }

            const uaString = req.headers['user-agent'] || null;
            const ip = req.ip || req.connection.remoteAddress || null;

            const { accessToken, refreshToken: newRefreshToken } = await this.authService.refresh({
                refreshToken,
                ua: uaString,
                ip,
            });

            res.cookie('refresh_token', newRefreshToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/auth',
                maxAge: 14 * 24 * 60 * 60 * 1000,
            });

            res.cookie('access_token', accessToken, {
                httpOnly: true,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'strict',
                path: '/',
                maxAge: 60 * 60 * 1000,
            });

            return res.json({ success: true, message: 'Token refreshed successfully' });
        } catch (error) {
            console.error('Refresh token error:', error);
            res.clearCookie('refresh_token', { path: '/auth' });
            res.clearCookie('access_token', { path: '/' });
            return res.status(401).json({ success: false, message: error.message || 'Token refresh failed' });
        }
    };
    
    // user change password by themself 
    putChangePassword = async (req, res) => {
        try {
            const { oldPassword, newPassword, confirmPassword, nowEmail } = req.body;
            if (!nowEmail) {
                throw new Error('Please enter your email to validate.'); 
            }

            if (!oldPassword || !newPassword) {
                return res.status(400).json({ success: false, message: 'All fields are required' });
            }

            if (confirmPassword && newPassword !== confirmPassword) {
                return res.status(400).json({ success: false, message: 'New passwords do not match' });
            }

            const result = await this.authService.changePassword({
                userId: req.user.sub,
                email: nowEmail,
                oldPassword,
                newPassword,
            });

            res.clearCookie('refresh_token', { path: '/auth' });
            res.clearCookie('access_token', { path: '/' });

            return res.json({ success: true, message: result.message });
        } catch (error) {
            console.error('Change password error:', error);
            return res.status(400).json({ success: false, message: error.message || 'Password change failed' });
        }
    };
}
        
module.exports = new AuthController(authService, userRepository);