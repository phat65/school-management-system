const authRouter = require('./authRoute');
const userRouter = require('./userRoute');
const adminRouter = require('./adminRoute');
const lecturerRouter = require('./lecturerRoute');
const studentRouter = require('./studentRoute');
const studentClassRoute = require('./studentClassRoute');

// 1. THÊM DÒNG NÀY: Import Controller để xử lý logic lấy điểm
const studentController = require('../controllers/studentController');

module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/", userRouter);
    app.use("/admin", adminRouter);
    app.use("/lecturer", lecturerRouter);
    app.use("/student", studentRouter);
    app.use('/classes', studentClassRoute);


    app.get('/api/student/:studentId/enrollments', studentController.getEnrollmentsByStudent);
};