const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwtUtil = require("../utils/jwt");
const { sequelize } = require("../models");
const userRepository = require("../repositories/eloquent/userRepository");
const rtRepo = require('../repositories/eloquent/refreshTokenRepository'); 

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex');
}
exports.signup = async ({
  email,
  password,
  fullName,
  username,
  studentCode,
}) => {
  //Input validation
  if (!email || !password || !username) {
    throw new Error("All fields are required.");
  }
  if (password.length < 10) {
    throw new Object.assign(
      new Error("Password must be at least 10 characters long."),
      {
        status: 422,
      }
    );
  }
  // unique check
  if (await userRepository.findByEmail(email)) {
    throw Object.assign(new Error("Email already exists"), { status: 409 });
  }
  const passwordHash = await bcrypt.hash(password, 10);
  //hash password
  try {
    const userId = await userRepository.createUserWithDefaultRole({
      username,
      email,
      passwordHash,
      fullName,
      studentCode,
    });
    return { userId, message: "User registered successfully" };
  } catch (err) {
    if (err.name === "SequelizeUniqueConstraintError") {
      throw Object.assign(new Error("Duplicate email or username"), {
        status: 409,
      });
    }
    throw err;
  }
};

exports.login = async ({ identifier, password, ua, ip }) => {
  if (identifier.includes("@")) {
    user = await userRepository.findByEmail(identifier);
  } else if (/^[0-9]{6,10}$/.test(identifier)) {
    user = await userRepository.findByStudentCode(identifier);
  } else {
    user = await userRepository.findByUsername(identifier);
  }
  if (!user) {
    throw Object.assign(new Error("User not found"), { status: 404 });
  }
  const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);
  if (!isPasswordCorrect) {
    throw Object.assign(new Error("Invalid password"), { status: 401 });
  }
  const roles = await userRepository.getUserRoles(user.user_id);
  const accessToken = jwtUtil.generateAccessToken({
    sub: user.user_id,
    email: user.email,
    roles,
  });
  const refreshToken = jwtUtil.generateRefreshToken({ sub: user.user_id });

  // save refresh (hash)
  const t = await sequelize.transaction();
  try {
    if (rtRepo?.create) {
      await rtRepo.create(
        {
          user_id: user.user_id,
          token_hash: sha256(refreshToken),
          user_agent: ua || null,
          ip: ip || null,
          expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          revoked: false,
          created_at: new Date(),
        },
        t
      );
    }
    await t.commit();
  } catch (e) {
    await t.rollback();
    throw e;
  }

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.user_id,
      email: user.email,
      username: user.username,
      roles,
    },
  };
};

exports.refresh = async ({ refreshToken, ua, ip }) => {
  let payload;
  try {
    payload = jwtUtil.verifyRefreshToken(refreshToken);
  } catch {
    const e = new Error("Invalid refresh token");
    e.status = 401;
    throw e;
  }

  const row = await rtRepo.findValidByHash(sha256(refreshToken));
  if (!row) {
    const e = new Error("Refresh token not recognized");
    e.status = 401;
    throw e;
  }
  if (new Date(row.expires_at).getTime() <= Date.now() || row.revoked) {
    const e = new Error("Refresh token expired/revoked");
    e.status = 401;
    throw e;
  }
  if (row.user_id !== payload.sub) {
    const e = new Error("Token user mismatch");
    e.status = 401;
    throw e;
  }

  // rotate
  const t = await sequelize.transaction();
  try {
    await rtRepo.revokeById(row.id, t);

    const roles = await userRepository.getUserRoles(payload.sub);
    const newAccess = jwtUtil.generateAccessToken({
      sub: payload.sub,
      email: null,
      roles,
    });
    const newRefresh = jwtUtil.generateRefreshToken({ sub: payload.sub });

    await rtRepo.create(
      {
        user_id: payload.sub,
        token_hash: sha256(newRefresh),
        user_agent: ua || null,
        ip: ip || null,
        expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        revoked: false,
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
};
