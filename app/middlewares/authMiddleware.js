const { verifyAccessToken } = require('../utils/jwt');
const db = require('../models'); 

module.exports = async (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = bearerToken || req.cookies?.access_token || null;

    if (!token) return res.status(401).json({ message: 'No token provided' });

    try {
        const decoded = verifyAccessToken(token);

        const user = await db.Users.findByPk(decoded.sub, {
            include: [
                {
                    model: db.Roles,
                    include: [{
                        model: db.Permissions,
                        attributes: ['slug'],
                        through: { attributes: [] }
                    }],
                    through: { attributes: [] }
                },
                { model: db.Assistants, required: false },
                { model: db.Students, required: false },
                { model: db.Admins, required: false },
                { model: db.Lecturers, required: false }
            ]
        });

        if (!user) return res.status(401).json({ message: 'User not found' });

        const permissions = user.Roles.reduce((acc, role) => {
            const rolePerms = role.Permissions.map(p => p.slug);
            return [...acc, ...rolePerms];
        }, []);

        const uniquePermissions = [...new Set(permissions)];

        req.user = user.toJSON();
        
        req.user.permissions = uniquePermissions; 
        
        req.user.can = (permission) => uniquePermissions.includes(permission);

        req.user.Assistant = user.Assistants; 
        req.user.Student = user.Students;
        // ...

        next();

    } catch (err) {
        console.error("Auth Middleware Error:", err);
        return res.status(500).json({ error: err.message });
    }
};