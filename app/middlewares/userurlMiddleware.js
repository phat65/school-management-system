
module.exports = (paramKey = 'userId') => (req, res, next) => {
    const isAdmin = (req.user.roles || []).includes('admin');
    const requested = String(req.params[paramKey] || '');
    const me = String(req.user.sub);
    if (isAdmin || requested === me) return next();
    return res.status(403).json({ error: 'Forbidden' });
};
