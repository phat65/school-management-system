const authRouter = require('./authRoute');
const userRouter = require('./userRoute');
const adminRouter = require('./adminRoute');
const assistantRouter = require('./assistantRoute');
const lecturerRouter = require('./lecturerRoute');
const studentRouter = require('./studentRoute');
const studentClassRoute = require('./studentClassRoute');
const scheduleRouter = require('./scheduleRoute');

// 1. THÊM DÒNG NÀY: Import Controller để xử lý logic lấy điểm
const studentController = require('../controllers/studentController');

module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/admin", adminRouter);
    app.use("/assistant", assistantRouter);
    app.use("/lecturer", lecturerRouter);
    app.use("/student", studentRouter);
    app.use("/lecturer", lecturerRouter);
    app.use('/api/schedules', scheduleRouter);
    app.use('/classes', studentClassRoute);
    app.get('/api/student/:studentId/enrollments', studentController.getEnrollmentsByStudent);
    app.use("/", userRouter);
};