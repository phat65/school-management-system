const crypto = require("crypto");
const bcryptjs = require("bcryptjs");
const userRepository = require("../repositories/userRepository");
const refreshtokRepo = require("../repositories/authRepository");
const jwtUtil = require("../utils/jwt");
const { sequelize } = require("../models");
const {
    NotFoundError,
    UnauthorizedError,
    ValidationError,
} = require("../errors");
function sha256(data) {
    return crypto.createHash("sha256").update(data).digest("hex");
}
class AuthService {
    constructor(userRepository, refreshtokRepo, sequelize) {
        this.userRepository = userRepository;
        this.refreshtokRepo = refreshtokRepo;
        this.sequelize = sequelize;
    }

  async login({ identifier, password, ua, ip}) {
    let user;
    if (identifier.includes("@")) {
      user = await this.userRepository.findByEmail(identifier);
    } else if (/^[A-Za-z0-9]{6,12}$/.test(identifier)) {
      user = await this.userRepository.findByStudentCode(identifier);
    } else {
      user = await this.userRepository.findByUsername(identifier);
    }

    if (!user) {
      throw new NotFoundError("User not found");
    }
  
    const isPasswordCorrect = await bcryptjs.compare(
      password,
      user.password_hash
    );
    if (!isPasswordCorrect) {
      throw new UnauthorizedError("Invalid password");
    }

    const roles = await this.userRepository.getUserRoles(user.user_id);
    const accessToken = jwtUtil.generateAccessToken({
      sub: user.user_id,
      email: user.email,
      roles,
    });
    const refreshToken = jwtUtil.generateRefreshToken({ sub: user.user_id });

    const t = await this.sequelize.transaction();
    try {
      const tokenData = {
        user_id: user.user_id,
        refresh_token_hash: sha256(refreshToken),
        user_agent: ua || null,
        ip: ip || null,
        refresh_expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        is_revoked: false,
        last_used_at: new Date(),
        created_at: new Date(),
      };
      await this.refreshtokRepo.CreateRefreshTokens(tokenData, t);
      await t.commit();
    } catch (e) {
      console.error(" Error saving token:", e.message);
      console.error("Stack:", e.stack);
      await t.rollback();
      throw e;
    }

    return {
      accessToken,
      refreshToken,
      user: {
        user_id: user.user_id, // user_id
        email: user.email,
        username: user.username,
        student_code: user.Student?.student_code || null,
        user_agent: ua || null,
        ip: ip || null,
        full_name: user.full_name,
        roles,
      },
    };
  }

  async refresh({ refreshToken, ua, ip }) {
    let payload;
    try {
      payload = jwtUtil.verifyRefreshToken(refreshToken);
    } catch {
      throw new UnauthorizedError("Invalid refresh token");
    }

    const row = await this.refreshtokRepo.FindValidByHash(sha256(refreshToken));
    if (!row) {
      throw new UnauthorizedError("Refresh token not recognized");
    }
    if (
      new Date(row.refresh_expires_at).getTime() <= Date.now() ||
      row.is_revoked
    ) {
      throw new UnauthorizedError("Refresh token expired/revoked");
    }
    if (row.user_id !== payload.sub) {
      throw new UnauthorizedError("Token user mismatch");
    }

    const t = await this.sequelize.transaction();
    try {
      await this.refreshtokRepo.RevokeById(row.user_token_id, t);

      const roles = await this.userRepository.getUserRoles(payload.sub);
      const newAccess = jwtUtil.generateAccessToken({
        sub: payload.sub,
        email: null,
        roles,
      });
      const newRefresh = jwtUtil.generateRefreshToken({ sub: payload.sub });

      await this.refreshtokRepo.CreateRefreshTokens(
        {
          user_id: payload.sub,
          refresh_token_hash: sha256(newRefresh),
          user_agent: ua || null,
          ip: ip || null,
          refresh_expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          is_revoked: false,
          last_used_at: new Date(),
          created_at: new Date(),
        },
        t
      );

      await t.commit();
      return { accessToken: newAccess, refreshToken: newRefresh };
    } catch (e) {
      await t.rollback();
      throw e;
    }
  }

  async changePassword({ userId, email, oldPassword, newPassword }) {
        const user = await this.userRepository.findById(userId); 
        if (!user) {
            throw new NotFoundError("User not found");
        }
        const submittedEmail = email ? email.toLowerCase() : null;
        const userEmail = user.email ? user.email.toLowerCase() : null;

        if (!submittedEmail || userEmail !== submittedEmail) {
        throw new UnauthorizedError("Email is not correct.");
      }
        const isoldPasswordCorrect = await bcryptjs.compare(oldPassword, user.password_hash);
        if (!isoldPasswordCorrect) {
            throw new UnauthorizedError("Old password incorrect");
        }
        if (newPassword.length < 10) {
            throw new ValidationError("New password too short (min 10)");
        }
        const newpasswordSame = await bcryptjs.compare(newPassword, user.password_hash); 
        if (newpasswordSame) {
            throw new ValidationError("New password must be different from the old one");
        }
        
        const newHash = await bcryptjs.hash(newPassword, 10);
        await this.userRepository.updatePasswordHash(userId, newHash);

        if (this.refreshtokRepo) await this.refreshtokRepo.RevokeAllOfUser(userId);
        
        return { message: "Password changed successfully" };
    }
    async findUserByEmail(email) {
        return this.userRepository.findByEmail(email);
    }
    
    async resetPasswordByEmail({ email, newPassword }) {
        const user = await this.userRepository.findByEmail(email);
        if (!user) {
            throw new NotFoundError("User not found");
        }
        
        if (!newPassword || newPassword.length < 10) {
            throw new ValidationError("New password too short (min 10)");
        }
        const same = await bcryptjs.compare(newPassword, user.password_hash);
        if (same) {
            throw new ValidationError("New password must be different from the old one");
        }

        const newHash = await bcryptjs.hash(newPassword, 10);
        await this.userRepository.updatePasswordHash(user.user_id, newHash);

        if (this.refreshtokRepo) {
            try {
                await this.refreshtokRepo.RevokeAllOfUser(user.user_id);
            } catch (error) {
                console.error("Error revoking refresh tokens:", error);
            }
        }
        return { message: "Password reset successfully" };
    }
}

module.exports = new AuthService(userRepository, refreshtokRepo, sequelize);