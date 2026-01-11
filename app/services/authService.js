const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const authRepository = require('../repositories/authRepository');
const jwtUtil = require('../utils/jwt');
const { sequelize } = require('../models');
const {
    NotFoundError,
    UnauthorizedError,
    ValidationError,
} = require('../errors');

// Helper
function sha256(data) {
    return crypto.createHash('sha256').update(data).digest('hex');
}

class AuthService {
    constructor(userRepository, authRepository, sequelize) {
        this.userRepository = userRepository;
        this.authRepository = authRepository;
        this.sequelize = sequelize;
    }

    /**
     * User login with multiple identifier support
     * Priority: Email -> Username -> StudentCode -> LecturerCode -> AdminCode -> AssistantCode
     */
    async login({ identifier, password, ua, ip }) {
        try {
            if (!identifier || !password) {
                throw new ValidationError('Identifier and password are required');
            }
            const normalized = String(identifier).trim();

            let user = null;
            
            // Check if Email format
            if (normalized.includes('@')) {
                user = await this.userRepository.findByEmail(normalized);
            }
            
            // Try Username
            if (!user) {
                user = await this.userRepository.findByUsername(normalized);
            }
            
            // Try Student Code
            if (!user) {
                user = await this.userRepository.findByStudentCode(normalized);
            }
            
            // Try Lecturer Code
            if (!user) {
                user = await this.userRepository.findByLecturerCode(normalized);
            }
            
            // Try Admin Code
            if (!user) {
                user = await this.userRepository.findByAdminCode(normalized);
            }
            
            // Try Assistant Code
            if (!user) {
                user = await this.userRepository.findByAssistantCode(normalized);
            }

            // Verify User Status
            if (!user) {
                throw new UnauthorizedError('Username, email, or user code not found');
            }
            if (!user.is_active) {
                throw new UnauthorizedError('Account is inactive. Please contact administrator.');
            }
            if (user.is_deleted) {
                throw new UnauthorizedError('Account has been deleted. Please contact administrator.');
            }

            // Verify Password
            const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);
            if (!isPasswordCorrect) {
                throw new UnauthorizedError('Password is incorrect');
            }

            // Check Roles
            const roles = await this.userRepository.getUserRoles(user.user_id);
            if (!roles || roles.length === 0) {
                throw new UnauthorizedError('No role assigned. Please contact administrator.');
            }

            // Generate Tokens
            const accessToken = jwtUtil.generateAccessToken({
                sub: user.user_id,
                email: user.email,
                username: user.username,
                roles,
            });

            const refreshToken = jwtUtil.generateRefreshToken({ 
                sub: user.user_id 
            });

            const transaction = await this.sequelize.transaction();
            try {
                // Create Refresh Token Record
                // Refresh token lifetime: 2 days (aligns with 60-minute auto logout)
                const tokenData = {
                    user_id: user.user_id,
                    refresh_token_hash: sha256(refreshToken),
                    user_agent: ua || 'Unknown',
                    ip: ip || 'Unknown',
                    refresh_expires_at: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days
                    is_revoked: false,
                    last_used_at: new Date(),
                };
                
                await this.authRepository.createRefreshToken(tokenData, transaction);
                
                // Update last login
                await this.userRepository.updateLastLogin(user.user_id, transaction);
                
                await transaction.commit();
            } catch (err) {
                await transaction.rollback();
                throw err;
            }

            // Prepare user response data
            const userData = {
                user_id: user.user_id,
                email: user.email,
                username: user.username,
                full_name: user.full_name,
                avatar_url: user.avatar_url,
                roles,
            };

            // Add role-specific data
            if (user.student) {
                userData.student_code = user.student.student_code;
                userData.major_id = user.student.major_id;
            }
            if (user.lecturer) {
                userData.lecturer_code = user.lecturer.lecturer_code;
                userData.department_id = user.lecturer.department_id;
            }
            if (user.admin) {
                userData.admin_code = user.admin.admin_code;
            }
            if (user.assistant) {
                userData.assistant_code = user.assistant.assistant_code;
                userData.department_id = user.assistant.department_id;
            }

            return {
                accessToken,
                refreshToken,
                user: userData,
            };
        } catch (error) {
            if (error instanceof NotFoundError ||
                error instanceof UnauthorizedError ||
                error instanceof ValidationError) {
                throw error;
            }
            throw new Error(`Service Error - login: ${error.message}`);
        }
    }

    // Refresh access token using refresh token
    async refresh({ refreshToken, ua, ip }) {
        try {
            if (!refreshToken) {
                throw new ValidationError('Refresh token is required');
            }

            // Verify JWT signature and expiration
            let payload;
            try {
                payload = jwtUtil.verifyRefreshToken(refreshToken);
            } catch (err) {
                throw new UnauthorizedError('Invalid or expired refresh token');
            }

            // Validate against Database
            const tokenHash = sha256(refreshToken);
            const storedToken = await this.authRepository.findValidTokenByHash(tokenHash);
            
            if (!storedToken) {
                throw new UnauthorizedError('Refresh token not found or has been revoked');
            }
            
            if (new Date(storedToken.refresh_expires_at).getTime() <= Date.now()) {
                throw new UnauthorizedError('Refresh token has expired');
            }
            
            if (storedToken.is_revoked) {
                throw new UnauthorizedError('Refresh token has been revoked');
            }
            
            if (storedToken.user_id !== payload.sub) {
                throw new UnauthorizedError('Token user mismatch');
            }

            // Check User Status
            const user = await this.userRepository.findById(payload.sub);
            if (!user) {
                throw new UnauthorizedError('User not found');
            }
            if (!user.is_active || user.is_deleted) {
                throw new UnauthorizedError('User account is inactive or deleted');
            }

            const transaction = await this.sequelize.transaction();
            try {
                // Revoke old token
                await this.authRepository.revokeTokenById(storedToken.user_token_id, transaction);

                // Get latest roles
                const roles = await this.userRepository.getUserRoles(payload.sub);
                if (!roles || roles.length === 0) {
                    throw new UnauthorizedError('No role assigned');
                }

                // Generate new tokens
                const newAccessToken = jwtUtil.generateAccessToken({
                    sub: payload.sub,
                    email: user.email,
                    username: user.username,
                    roles,
                });

                const newRefreshToken = jwtUtil.generateRefreshToken({ 
                    sub: payload.sub 
                });

                // Save new refresh token (2 days lifetime)
                const newTokenData = {
                    user_id: payload.sub,
                    refresh_token_hash: sha256(newRefreshToken),
                    user_agent: ua || storedToken.user_agent,
                    ip: ip || storedToken.ip,
                    refresh_expires_at: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // 2 days
                    is_revoked: false,
                    last_used_at: new Date(),
                };

                await this.authRepository.createRefreshToken(newTokenData, transaction);
                await transaction.commit();

                return {
                    accessToken: newAccessToken,
                    refreshToken: newRefreshToken,
                };
            } catch (err) {
                await transaction.rollback();
                throw err;
            }
        } catch (error) {
            if (error instanceof UnauthorizedError || 
                error instanceof ValidationError) {
                throw error;
            }
            throw new Error(`Service Error - refresh: ${error.message}`);
        }
    }

    /**
     * Change password (requires old password verification)
     * Revokes all refresh tokens after successful change
     */
    async changePassword({ userId, email, oldPassword, newPassword }) {
        try {
            // Validate input
            if (!userId || !oldPassword || !newPassword) {
                throw new ValidationError('All fields are required');
            }
            if (newPassword.length < 8) {
                throw new ValidationError('New password must be at least 8 characters');
            }

            // Get user with password_hash
            const user = await this.userRepository.findById(userId, { includePassword: true });
            if (!user) {
                throw new NotFoundError('User not found');
            }

            // Validate password_hash exists
            if (!user.password_hash) {
                throw new Error('User password hash not found in database');
            }

            // Verify email
            const submittedEmail = email ? String(email).toLowerCase().trim() : null;
            const userEmail = user.email ? String(user.email).toLowerCase().trim() : null;

            if (!submittedEmail || userEmail !== submittedEmail) {
                throw new UnauthorizedError("Email does not match user record");
            }

            // Verify old password
            const isOldPasswordCorrect = await bcrypt.compare(oldPassword, user.password_hash);
            if (!isOldPasswordCorrect) {
                throw new UnauthorizedError('Current password is incorrect');
            }

            // Verify new password is different
            const isSamePassword = await bcrypt.compare(newPassword, user.password_hash);
            if (isSamePassword) {
                throw new ValidationError('New password must be different from current password');
            }

            // Hash new password
            const newPasswordHash = await bcrypt.hash(newPassword, 10);

            const transaction = await this.sequelize.transaction();
            try {
                // Update password
                await this.userRepository.updatePasswordHash(userId, newPasswordHash, transaction);

                // Revoke all refresh tokens (force re-login on all devices)
                await this.authRepository.revokeAllTokensByUser(userId, transaction);

                await transaction.commit();

                return { 
                    success: true, 
                    message: 'Password changed successfully. Please login again on all devices.' 
                };
            } catch (err) {
                await transaction.rollback();
                throw err;
            }
        } catch (error) {
            if (error instanceof NotFoundError ||
                error instanceof UnauthorizedError ||
                error instanceof ValidationError) {
                throw error;
            }
            throw new Error(`Service Error - changePassword: ${error.message}`);
        }
    }

    // Logout from current device (hard delete token for cleanup)
    async logout(refreshToken) {
        try {
            if (!refreshToken) {
                return { success: true, message: 'No active session found' };
            }

            const tokenHash = sha256(refreshToken);
            const storedToken = await this.authRepository.findValidTokenByHash(tokenHash);

            if (storedToken && !storedToken.is_revoked) {
                // Hard delete for normal logout - cleanup immediately
                await this.authRepository.deleteTokenById(storedToken.user_token_id);
            }

            return { success: true, message: 'Logged out successfully' };
        } catch (error) {
            // Always return success for logout
            console.error('Logout error:', error);
            return { success: true, message: 'Logged out successfully' };
        }
    }

    // Logout from all devices (revoke all refresh tokens)\
    async logoutAll(userId) {
        try {
            if (!userId) {
                throw new ValidationError('User ID is required');
            }

            await this.authRepository.revokeAllTokensByUser(userId);

            return { 
                success: true, 
                message: 'Logged out from all devices successfully' 
            };
        } catch (error) {
            if (error instanceof ValidationError) {
                throw error;
            }
            throw new Error(`Service Error - logoutAll: ${error.message}`);
        }
    }
}

module.exports = new AuthService(userRepository, authRepository, sequelize);