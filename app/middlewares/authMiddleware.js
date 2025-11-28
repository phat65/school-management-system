const { verifyAccessToken: verifyAccess } = require('../utils/jwt');

module.exports = (req, res, next) => {
  const authorizationHeader = req.headers.authorization || '';
  const token = authorizationHeader.startsWith('Bearer ') ? authorizationHeader.slice(7).trim() : null;
  if (!token) return res.status(401).json({ error: 'Unauthorized: Token missing' });

  try {
    req.user = verifyAccess(token);
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired' });  
    }
    res.status(401).json({ error: 'Invalid token' });
  }
};
