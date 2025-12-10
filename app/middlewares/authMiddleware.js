const { verifyAccessToken } = require('../utils/jwt');
const db = require('../models');

// Auth middleware: verify JWT, load user + role-specific data, attach to req.user
module.exports = async (req, res, next) => {
    try {
        // 1) Extract token from Authorization header or cookie
        const authHeader = req.headers.authorization || '';
        const bearerToken = authHeader.startsWith('Bearer ')
            ? authHeader.slice(7).trim()
            : null;
        const token = bearerToken || req.cookies?.access_token || null;

        if (!token) {
            if (req.xhr || req.path.includes('/api/')) {
                return res.status(401).json({
                    success: false,
                    message: 'No token provided',
                });
            }
            return res.redirect('/auth/login');
        }

        // 2) Verify token
        const decoded = verifyAccessToken(token);
        const userId = decoded.sub;

        // 3) Load user, permissions, and role-specific records in parallel
        const [
            user,
            permissionsRaw,
            assistant,
            student,
            admin,
            lecturer,
        ] = await Promise.all([
            db.Users.findByPk(userId, {
                attributes: [
                    'user_id',
                    'username',
                    'email',
                    'first_name',
                    'last_name',
                    'full_name',
                    'date_of_birth',
                    'gender',
                    'phone',
                    'address',
                    'avatar_url',
                    'is_active',
                    'last_login_at',
                    'created_at',
                ],
            }),

            db.sequelize.query(
                `
                SELECT DISTINCT p.* 
                FROM Permissions p
                JOIN RolePermissions rp ON p.permission_id = rp.permission_id
                JOIN Roles r ON rp.role_id = r.role_id
                JOIN UserRoles ur ON r.role_id = ur.role_id
                WHERE ur.user_id = :uid
                    AND ur.is_active = true
                    AND r.is_active = true
                    AND p.is_active = true
                `,
                {
                    replacements: { uid: userId },
                    type: db.sequelize.QueryTypes.SELECT,
                }
            ),

            db.Assistants
                ? db.Assistants.findOne({
                        where: { user_id: userId },
                        include: [
                            {
                                model: db.Departments,
                                as: 'department',
                                attributes: ['department_id', 'department_code', 'department_name'],
                            },
                        ],
                })
                : null,

            db.Students
                ? db.Students.findOne({
                        where: { user_id: userId },
                        include: [
                            {
                                model: db.Majors,
                                as: 'major',
                                attributes: ['major_id', 'major_code', 'major_name', 'department_id'],
                            },
                        ],
                })
                : null,

            db.Admins ? db.Admins.findOne({ where: { user_id: userId } }) : null,

            db.Lecturers
                ? db.Lecturers.findOne({
                        where: { user_id: userId },
                        include: [
                            {
                                model: db.Departments,
                                as: 'department',
                                attributes: ['department_id', 'department_code', 'department_name'],
                            },
                        ],
                })
                : null,
        ]);

        // 4) Validate user
        if (!user) {
            if (req.xhr || req.path.includes('/api/')) {
                return res.status(401).json({ success: false, message: 'User not found' });
            }
            return res.redirect('/auth/login');
        }

        if (!user.is_active) {
            if (req.xhr || req.path.includes('/api/')) {
                return res.status(403).json({ success: false, message: 'User account is inactive' });
            }
            return res.redirect('/auth/login');
        }

        // 5) Extract permission names (make best-effort to find name column)
        let uniquePermissions = [];
        if (Array.isArray(permissionsRaw) && permissionsRaw.length > 0) {
            const sample = permissionsRaw[0];
            const keyName =
                (sample.permission_name && 'permission_name') ||
                (sample.slug && 'slug') ||
                (sample.name && 'name') ||
                (sample.code && 'code') ||
                (sample.title && 'title') ||
                Object.keys(sample).find(
                    (k) => typeof sample[k] === 'string' && k !== 'created_at' && k !== 'updated_at'
                );

            if (keyName) uniquePermissions = [...new Set(permissionsRaw.map((r) => r[keyName]))];
            else console.warn('Could not determine permission name column. Sample:', sample);
        }

        // 6) Load roles
        const userRoles = await db.sequelize.query(
            `
            SELECT r.role_name
            FROM Roles r
            JOIN UserRoles ur ON r.role_id = ur.role_id
            WHERE ur.user_id = :uid
                AND ur.is_active = true
                AND r.is_active = true
            `,
            {
                replacements: { uid: userId },
                type: db.sequelize.QueryTypes.SELECT,
            }
        );
        const roles = userRoles.map((r) => r.role_name);

        // 7) Determine primary role
        let role = 'user';
        if (roles.includes('admin')) role = 'admin';
        else if (roles.includes('assistant')) role = 'assistant';
        else if (roles.includes('lecturer')) role = 'lecturer';
        else if (roles.includes('student')) role = 'student';

        // 8) Attach normalized user object
        req.user = user.toJSON();
        req.user.user_id = userId;
        req.user.sub = userId;
        req.user.role = role;
        req.user.roles = roles;
        req.user.permissions = uniquePermissions;
        req.user.can = (permission) => uniquePermissions.includes(permission);
        req.user.hasRole = (roleName) => roles.includes(roleName);

        // 9) Attach role-specific records if present
        if (assistant) req.user.Assistant = assistant.toJSON();
        if (student) req.user.Student = student.toJSON();
        if (admin) req.user.Admin = admin.toJSON();
        if (lecturer) req.user.Lecturer = lecturer.toJSON();

        return next();
    } catch (error) {
        // JWT errors
        if (error.name === 'TokenExpiredError') {
            console.error('Token expired:', error);
            if (req.xhr || req.path.includes('/api/')) {
                return res
                    .status(401)
                    .json({ success: false, message: 'Token expired', code: 'TOKEN_EXPIRED' });
            }
            return res.redirect('/auth/login');
        }

        if (error.name === 'JsonWebTokenError') {
            console.error('Invalid token:', error);
            if (req.xhr || req.path.includes('/api/')) {
                return res
                    .status(401)
                    .json({ success: false, message: 'Invalid token', code: 'INVALID_TOKEN' });
            }
            return res.redirect('/auth/login');
        }

        // Other errors
        console.error('Auth middleware error:', error);
        if (req.xhr || req.path.includes('/api/')) {
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: process.env.NODE_ENV === 'development' ? error.message : undefined,
            });
        }
        return res.redirect('/auth/login');
    }
};