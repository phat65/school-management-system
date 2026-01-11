const authService = require('../services/authService');
const userRepository = require('../repositories/userRepository');
const { pushToast, consumeToasts } = require('../utils/sessionToast');
const { parseErrorMessage } = require('../utils/errorHelper');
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

  // GET /auth/login
  getLogin = (req, res) => {
    if (req.query.logout === '1') {
      pushToast(req, { type: 'success', message: 'You have been logged out successfully.' });
    }

    const toasts = consumeToasts(req);

    return res.render('auth/login', {
      layout: 'layouts/auth',
      title: 'Login',
      pageCSS: '/css/modules/auth/login.css',
      pageJS: '/js/components/fa-eye.js',
      toasts,
    });
  };

  // POST /auth/login
  postLogin = async (req, res) => {
    try {
      const { identifier, password } = req.body;
      if (!identifier || !password) {
        pushToast(req, { type: 'error', message: 'Email/Username and password are required' });
        const toasts = consumeToasts(req);
        return res.render('auth/login', {
          layout: 'layouts/auth',
          title: 'Login',
          pageCSS: '/css/modules/auth/login.css',
          pageJS: '/js/components/fa-eye.js',
          error: 'Email/Username and password are required',
          identifier,
          toasts,
        });
      }

      const uaString = req.useragent?.source || req.headers['user-agent'] || null;
      const ip = req.ip || req.connection?.remoteAddress || null;

      const { accessToken, refreshToken, user } = await this.authService.login({
        identifier,
        password,
        ua: uaString,
        ip,
      });

      // Set cookies
      res.cookie('refresh_token', refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/auth',
        maxAge: 2 * 24 * 60 * 60 * 1000, // 2 days (match with DB token lifetime)
      });

      res.cookie('access_token', accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
        path: '/',
        maxAge: 60 * 60 * 1000,
      });

      const { roles = [] } = user;
      pushToast(req, { type: 'success', message: 'Logged in successfully.' });

      // Redirect based on roles (priority)
      if (roles.includes('admin')) return res.redirect('/admin/home');
      if (roles.includes('assistant')) return res.redirect('/assistant/home');
      if (roles.includes('lecturer')) return res.redirect('/lecturer/home');
      if (roles.includes('student')) return res.redirect('/student/home');

      return res.redirect('/');
    } catch (error) {
      console.error('Login error:', error);

      // Use helper to clean error message
      const msg = parseErrorMessage(error);
      
      pushToast(req, { type: 'error', message: msg });
      const toasts = consumeToasts(req);

      return res.render('auth/login', {
        layout: 'layouts/auth',
        title: 'Login',
        pageCSS: '/css/modules/auth/login.css',
        pageJS: '/js/components/fa-eye.js',
        error: msg,
        identifier: req.body.identifier,
        toasts,
      });
    }
  };

  // GET /auth/logout
  getLogout = async (req, res) => {
    try {
      const refreshToken = req.cookies?.refresh_token;
      
      if (refreshToken) {
        try {
          await this.authService.logout(refreshToken);
        } catch (err) {
          console.error('Failed to revoke refresh token:', err);
          // Continue logout process even if revoke fails
        }
      }

      // Clear all cookies
      res.clearCookie('access_token', { path: '/' });
      res.clearCookie('refresh_token', { path: '/auth' });
      res.clearCookie('connect.sid');

      // Destroy session
      if (req.session) {
        return req.session.destroy((err) => {
          if (err) {
            console.error('Session destroy error:', err);
          }
          return res.redirect('/auth/login?logout=1');
        });
      }

      return res.redirect('/auth/login?logout=1');
    } catch (error) {
      console.error('Logout error:', error);
      
      res.clearCookie('access_token', { path: '/' });
      res.clearCookie('refresh_token', { path: '/auth' });
      res.clearCookie('connect.sid');
      
      return res.redirect('/auth/login?logout=1');
    }
  };

  // POST /auth/logout
  postLogout = async (req, res) => {
    try {
      const refreshToken = req.cookies?.refresh_token;

      // 1. Thu hồi token trong database (nếu cần)
      if (refreshToken) {
        try {
          await this.authService.logout(refreshToken);
        } catch (err) {
          console.error('Revoke token error:', err);
        }
      }

      // 2. Xóa sạch Cookie (Quan trọng: Phải đúng path)
      res.clearCookie('access_token', { path: '/' });
      res.clearCookie('refresh_token', { path: '/auth' });
      res.clearCookie('connect.sid', { path: '/' });

      // 3. Hủy session nếu có
      if (req.session) {
        req.session.destroy((err) => {
          if (err) console.error('Session destroy error:', err);
        });
      }

      // 4. Trả về JSON 200 OK để JS biết là đã xóa xong
      return res.status(200).json({ 
        success: true, 
        message: 'Logged out successfully' 
      });

    } catch (error) {
      console.error('Logout API error:', error);
      // Dù lỗi vẫn cố gắng xóa cookie để user thoát được
      res.clearCookie('access_token', { path: '/' });
      res.clearCookie('refresh_token', { path: '/auth' });
      
      return res.status(500).json({ 
        success: false, 
        message: 'Logout failed but cookies cleared' 
      });
    }
  };

  // POST /auth/refresh (API)
  postRefresh = async (req, res) => {
    try {
      const refreshToken = req.cookies?.refresh_token;
      if (!refreshToken) {
        return res.status(401).json({ 
          success: false, 
          message: 'Refresh token not found' 
        });
      }

      const uaString = req.headers['user-agent'] || 'Unknown';
      const ip = req.ip || req.connection?.remoteAddress || 'Unknown';

      const { accessToken, refreshToken: newRefreshToken } = await this.authService.refresh({
        refreshToken,
        ua: uaString,
        ip,
      });

      const cookieOptions = {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'strict',
      };

      res.cookie('refresh_token', newRefreshToken, {
        ...cookieOptions,
        path: '/auth',
        maxAge: 2 * 24 * 60 * 60 * 1000, // 2 days (match with DB token lifetime)
      });

      res.cookie('access_token', accessToken, {
        ...cookieOptions,
        path: '/',
        maxAge: 60 * 60 * 1000, // 1 hour
      });

      return res.json({ success: true, message: 'Token refreshed successfully' });
    } catch (error) {
      console.error('Refresh token error:', error);
      
      res.clearCookie('refresh_token', { path: '/auth' });
      res.clearCookie('access_token', { path: '/' });
      
      return res.status(401).json({ 
        success: false, 
        message: parseErrorMessage(error) 
      });
    }
  };

  // PUT /auth/change-password (user self-change)
  putChangePassword = async (req, res) => {
    try {
      if (!req.user || (!req.user.user_id && !req.user.sub)) {
        return res.status(401).json({ 
          success: false, 
          message: 'Authentication required' 
        });
      }

      const userId = req.user.user_id || req.user.sub;
      const { oldPassword, newPassword, confirmPassword, confirm, nowEmail } = req.body || {};
      const confirmPwd = confirmPassword || confirm;

      // Validation
      if (!nowEmail) {
        return res.status(400).json({ 
          success: false, 
          message: 'Please enter your email to validate.' 
        });
      }

      if (!oldPassword || !newPassword) {
        return res.status(400).json({ 
          success: false, 
          message: 'All fields are required' 
        });
      }

      if (confirmPwd && newPassword !== confirmPwd) {
        return res.status(400).json({ 
          success: false, 
          message: 'New passwords do not match' 
        });
      }

      const result = await this.authService.changePassword({
        userId,
        email: nowEmail,
        oldPassword,
        newPassword,
      });

      res.clearCookie('refresh_token', { path: '/auth' });
      res.clearCookie('access_token', { path: '/' });

      return res.json({ success: true, message: result.message });
    } catch (error) {
      console.error('Change password error:', error);
      return res.status(400).json({ 
        success: false, 
        message: parseErrorMessage(error) 
      });
    }
  };
}

module.exports = new AuthController(authService, userRepository);