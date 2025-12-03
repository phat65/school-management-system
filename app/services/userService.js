const bcryptjs = require("bcryptjs");
// const crypto = require("crypto");
// const jwtUtil = require("../utils/jwt");
const { sequelize, Users } = require("../models");
const userRepository = require("../repositories/userRepository");
const refreshtokRepo = require("../repositories/authRepository");
const {
    NotFoundError,
    ValidationError,
    ConflictError,
    ForbiddenError,
} = require("../errors");

// function sha256(data) {
//     return crypto.createHash("sha256").update(data).digest("hex");
// }

const mustBeAdmin = (currentUser) => {
    const isAdmin = (currentUser?.roles || []).includes("admin");
    if (!isAdmin) {
        throw new ForbiddenError("Admin only");
    }
};

class UserService {
    constructor(userRepository, refreshTokenRepository, sequelize) {
        this.userRepository = userRepository;
        this.refreshtokRepo = refreshTokenRepository;
        this.sequelize = sequelize;
    }

    async signup({ email, password, fullName, username, studentCode }) {
        if (!email || !password || !username) {
            throw new ValidationError("All fields are required.");
        }
        if (password.length < 10) {
            throw new ValidationError("Password must be at least 10 characters long.");
        }

        if (await this.userRepository.findByEmail(email)) {
            throw new ConflictError("Email already exists");
        }
        
        const passwordHash = await bcryptjs.hash(password, 10);
        
        try {
            const userId = await this.userRepository.createUserWithDefaultRole({
                username,
                email,
                passwordHash,
                fullName,
                studentCode, 
            });
            return { userId, message: "User registered successfully" };
        } catch (err) {
            if (err.name === "SequelizeUniqueConstraintError") {
                throw new ConflictError("Duplicate email or username");
            }
            throw err;
        }
    }

    // change password by admin 
    async forceChangePassword({ targetUserId, newPassword, currentUser }) {
        mustBeAdmin(currentUser); 

        if (!newPassword || newPassword.length < 10) {
            throw new ValidationError("New password too short (min 10)");
        }

        const user = await Users.findByPk(targetUserId);
        if (!user) {
            throw new NotFoundError("User not found");
        }

        const newHash = await bcryptjs.hash(newPassword, 10);
        await Users.update(
            { password_hash: newHash, updated_at: new Date() },
            { where: { user_id: targetUserId } }
        );

        if (this.refreshtokRepo) await this.refreshtokRepo.RevokeAllOfUser(targetUserId);

        return { message: "Password changed by admin", userId: targetUserId };
    }
}

module.exports = new UserService(userRepository, refreshtokRepo, sequelize);