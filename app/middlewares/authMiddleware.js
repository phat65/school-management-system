// 
const { verifyAccessToken } = require('../utils/jwt');
const db = require('../models'); 
const {UnauthorizedError} = require('../errors');

module.exports = async (req, res, next) => {
    // 1. LẤY TOKEN
    const authHeader = req.headers.authorization || '';
    const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;
    const token = bearerToken || req.cookies?.access_token || null;

    const sendError = (status, msg) => {
        if (req.xhr || req.path.includes('/api/')) return res.status(status).json({ success: false, message: msg });
        return res.redirect('/auth/login');
    };

    if (!token) return sendError(401, 'Unauthorized: Token missing');

    try {
        const decoded = verifyAccessToken(token);
        const user = await db.Users.findByPk(decoded.sub);
        
        if (!user) {
            return sendError(401, 'User not found in database');
        }

        const currentUserId = user.user_id || user.id;

     
        
        let roleData = {};

        if (db.Admins) {
            const admin = await db.Admins.findOne({ where: { user_id: currentUserId } });
            if (admin) roleData.Admin = admin.toJSON ? admin.toJSON() : admin;
        }

        if (db.Lecturers) {
            const lecturer = await db.Lecturers.findOne({ where: { user_id: currentUserId } });
            if (lecturer) roleData.Lecturer = lecturer.toJSON ? lecturer.toJSON() : lecturer;
        }

        if (db.Assistants) {
            const assistant = await db.Assistants.findOne({ where: { user_id: currentUserId } });
            if (assistant) roleData.Assistant = assistant.toJSON ? assistant.toJSON() : assistant;
        }

        if (db.Students) {
            const student = await db.Students.findOne({ where: { user_id: currentUserId } });
            if (student) roleData.Student = student.toJSON ? student.toJSON() : student;
        }

        req.user = user.toJSON ? user.toJSON() : user;
        
        req.user.user_id = currentUserId; 
        req.user.sub = currentUserId;
        req.user.id = currentUserId;

       
        Object.assign(req.user, roleData);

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