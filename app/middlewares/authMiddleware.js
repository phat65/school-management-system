const { verifyAccessToken } = require('../utils/jwt');
const db = require('../models'); 

module.exports = async (req, res, next) => {
    // 1. LẤY TOKEN
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = bearerToken || req.cookies?.access_token || null;

    if (!token) return res.status(401).json({ message: 'No token provided' });

    try {
        const decoded = verifyAccessToken(token);
        const userId = decoded.sub;

        const [user, permissionsRaw, assistant, student, admin, lecturer] = await Promise.all([
            db.Users.findByPk(userId),

            db.sequelize.query(`
                SELECT DISTINCT p.* FROM Permissions p
                JOIN RolePermissions rp ON p.permission_id = rp.permission_id
                JOIN Roles r ON rp.role_id = r.role_id
                JOIN UserRoles ur ON r.role_id = ur.role_id
                WHERE ur.user_id = :uid
            `, { 
                replacements: { uid: userId }, 
                type: db.sequelize.QueryTypes.SELECT 
            }),

            db.Assistants ? db.Assistants.findOne({ where: { user_id: userId } }) : null,
            db.Students ? db.Students.findOne({ where: { user_id: userId } }) : null,
            db.Admins ? db.Admins.findOne({ where: { user_id: userId } }) : null,
            db.Lecturers ? db.Lecturers.findOne({ where: { user_id: userId } }) : null
        ]);

        if (!user) return res.status(401).json({ message: 'User not found' });
        let uniquePermissions = [];
        
        if (permissionsRaw.length > 0) {
            const sample = permissionsRaw[0];
            
                const keyName = sample.slug ? 'slug' 
                            : sample.name ? 'name' 
                            : sample.code ? 'code' 
                            : sample.title ? 'title' 
                            : sample.permission_name ? 'permission_name'
                            : Object.keys(sample).find(k => typeof sample[k] === 'string' && k !== 'created_at' && k !== 'updated_at');

            if (keyName) {
                uniquePermissions = permissionsRaw.map(row => row[keyName]);
            } else {
                console.warn(">>> CẢNH BÁO: Không tìm thấy cột tên quyền trong bảng Permissions. Data:", sample);
            }
        }

        req.user = user.toJSON();
        
        const finalId = user.user_id || user.id;
        req.user.user_id = finalId;
        req.user.id = finalId;
        req.user.sub = finalId;

        req.user.permissions = uniquePermissions;
        req.user.can = (perm) => uniquePermissions.includes(perm);

        if (assistant) req.user.Assistant = assistant.toJSON();
        if (student) req.user.Student = student.toJSON();
        if (admin) req.user.Admin = admin.toJSON();
        if (lecturer) req.user.Lecturer = lecturer.toJSON();

        next();

    } catch (err) {
        if (err.name === 'TokenExpiredError') {
                if (req.xhr || req.path.includes('/api/')) return res.status(401).json({ error: 'Token expired' });
                return res.redirect('/auth/login');
        }

        console.error(">>> AUTH MIDDLEWARE ERROR:", err);
        return res.status(500).json({ error: 'Internal Server Error', details: err.message });
    }
};