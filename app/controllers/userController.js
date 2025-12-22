const { verifyAccessToken } = require('../utils/jwt');
const authService = require('../services/authService');
const userRepo = require('../repositories/userRepository');
const { parseErrorMessage } = require('../utils/errorHelper');

class UserController {
  constructor(userRepo, authService) {
    this.userRepo = userRepo;
    this.authService = authService;
  }

  // Helper: map role -> dashboard path
  getDashboardPath(roles = []) {
    if (roles.includes('admin')) return '/admin';
    if (roles.includes('assistant')) return '/assistant';
    if (roles.includes('lecturer')) return '/lecturer';
    if (roles.includes('student')) return '/student';
    return '/auth/login'; // Changed from /user to /auth/login
  }

  getLoadingCheck = async (req, res) => {
    try {
      const accessToken = req.cookies?.access_token || null;
      const refreshToken = req.cookies?.refresh_token || null;

      const hasTokens = !!(accessToken || refreshToken);

      // Try to verify access token
      if (accessToken) {
        try {
          const decoded = verifyAccessToken(accessToken); 
          const roles = await this.userRepo.getUserRoles(decoded.sub);
          return res.redirect(this.getDashboardPath(roles));
        } catch (error) {
          console.log('Access token invalid, trying refresh token');
        }
      }

      // Try to refresh token
      if (refreshToken) {
        try {
          const { accessToken: newAccess, refreshToken: newRefresh } =
            await this.authService.refresh({
              refreshToken,
              ua: req.headers['user-agent'],
              ip: req.ip,
            });

          // Set cookies & Redirect
          res.cookie('refresh_token', newRefresh, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/auth',
            maxAge: 14 * 24 * 60 * 60 * 1000,
          });

          res.cookie('access_token', newAccess, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'strict',
            path: '/',
            maxAge: 60 * 60 * 1000,
          });

          const decoded = verifyAccessToken(newAccess);
          const roles = await this.userRepo.getUserRoles(decoded.sub);
          return res.redirect(this.getDashboardPath(roles));
        } catch (error) {
          console.error('Refresh token failed:', parseErrorMessage(error));
        }
      }

      const isExplicitTimeout = req.query.timeout; 

      let message;

      if (isExplicitTimeout || hasTokens) {
          message = 'Your session has expired. Please login again.';
      } else {
          message = 'You are not logged in';
      }
      
      return res.render('shared/loadingCheck', {
        layout: 'layouts/shared',
        title: 'Checking User',
        message: message,
        redirectUrl: '/auth/login',
      });

    } catch (err) {
      console.error('Controller Error - getLoadingCheck:', parseErrorMessage(err));
      return res.redirect('/auth/login');
    }
  };
}

module.exports = new UserController(userRepo, authService);