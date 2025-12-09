const { verifyAccessToken } = require('../utils/jwt');
const db = require('../models'); 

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

        // 2. TÌM USER GỐC (Bảng Users)
        // Lưu ý: Dùng db.Users (số nhiều) theo log của bạn
        const user = await db.Users.findByPk(decoded.sub);
        
        if (!user) {
            return sendError(401, 'User not found in database');
        }

        // Lấy ID chuẩn (xử lý trường hợp user_id vs id)
        const currentUserId = user.user_id || user.id;

        // 3. QUERY THÔNG TIN ROLE (Admin, Lecturer, Assistant, Student)
        // Chúng ta sẽ tìm trong tất cả các bảng để xem user này thuộc role nào
        // (Cách này hơi tốn query nhưng an toàn nhất nếu bạn chưa setup quan hệ chuẩn)
        
        let roleData = {};

        // --- Check Admin ---
        // (Kiểm tra db.Admins có tồn tại không trước khi query để tránh lỗi)
        if (db.Admins) {
            const admin = await db.Admins.findOne({ where: { user_id: currentUserId } });
            if (admin) roleData.Admin = admin.toJSON ? admin.toJSON() : admin;
        }

        // --- Check Lecturer ---
        if (db.Lecturers) {
            const lecturer = await db.Lecturers.findOne({ where: { user_id: currentUserId } });
            if (lecturer) roleData.Lecturer = lecturer.toJSON ? lecturer.toJSON() : lecturer;
        }

        // --- Check Assistant ---
        if (db.Assistants) {
            const assistant = await db.Assistants.findOne({ where: { user_id: currentUserId } });
            if (assistant) roleData.Assistant = assistant.toJSON ? assistant.toJSON() : assistant;
        }

        // --- Check Student ---
        if (db.Students) {
            const student = await db.Students.findOne({ where: { user_id: currentUserId } });
            if (student) roleData.Student = student.toJSON ? student.toJSON() : student;
        }

        // 4. GẮN VÀO REQ.USER
        req.user = user.toJSON ? user.toJSON() : user;
        
        // Map các biến ID
        req.user.user_id = currentUserId; 
        req.user.sub = currentUserId;
        req.user.id = currentUserId;

        // Gắn thông tin role tìm được vào req.user
        // Ví dụ: req.user.Lecturer, req.user.Admin...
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