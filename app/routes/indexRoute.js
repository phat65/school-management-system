const authRouter = require('./authRoute');
const userRouter = require('./userRoute');
const adminRouter = require('./adminRoute');
const assistantRouter = require('./assistantRoute');
const lecturerRouter = require('./lecturerRoute');
const studentRouter = require('./studentRoute');
const studentClassRoute = require('./studentClassRoute');

// 1. THÊM DÒNG NÀY: Import Controller để xử lý logic lấy điểm
const studentController = require('../controllers/studentController');

module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/admin", adminRouter);
    app.use("/assistant", assistantRouter);
    app.use("/lecturer", lecturerRouter);
    app.use("/student", studentRouter);
    app.use('/classes', studentClassRoute);

<<<<<<< HEAD

    app.get('/api/student/:studentId/enrollments', studentController.getEnrollmentsByStudent);
=======
    // Đặt route "/" CUỐI CÙNG
    app.use("/", userRouter);
>>>>>>> 83520a378a439055446adff1653c9afe6db1bbd6
};