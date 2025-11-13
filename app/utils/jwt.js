const jwt = require ('jsonwebtoken');

const ACCESS_TOKEN_SECRET = process.env.ACCESS_TOKEN_SECRET || 'secret_key_access';
const REFRESH_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET || 'secret_key_refresh';

const ACCESS_TOKEN_EXP = '1h';
const REFRESH_TOKEN_EXP = '14d';

// Generate Access and Refresh Tokens
exports.generateAccessToken = (user) => {
  return jwt.sign(
    {
      sub: user.user_id,
      email: user.email,
      role: user.role_name,
    },
    ACCESS_TOKEN_SECRET,
    { expiresIn: ACCESS_TOKEN_EXP }
  );
};

exports.generateRefreshToken = (user) => {
  return jwt.sign(
    { sub: user.user_id },
    REFRESH_TOKEN_SECRET,
    { expiresIn: REFRESH_TOKEN_EXP }
  );
};

// Verify Tokens
exports.verifyAccessToken = (token) => {
  try {
    return jwt.verify(token, ACCESS_TOKEN_SECRET);
  } catch (err) {
    throw new Error('Invalid or expired access token');
  }
};
// Verify refresh Tokens
exports.verifyRefreshToken = (token) => {
  try {
    return jwt.verify(token, REFRESH_TOKEN_SECRET);
  } catch (err) {
    throw new Error('Invalid or expired refresh token');
  }
};


//can add alias in here 
// exports.verifyAccess = exports.verifyAccessToken;
