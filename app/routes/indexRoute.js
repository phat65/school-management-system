const authRouter = require('./authRoute');
const userRouter = require('./userRoute');
const adminRouter = require('./adminRoute');
const lecturerRouter = require('./lecturerRoute');
const studentRouter = require('./studentRoute');
const studentClassRoute = require('./studentClassRoute');

module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/", userRouter);
    app.use("/admin", adminRouter);
    app.use("/lecturer", lecturerRouter);
    app.use("/student", studentRouter);
    app.use('/classes', studentClassRoute);
};