const authRouter = require('./authRoute');
const userRouter = require('./userRoute');
const adminRouter = require('./adminRoute');
const lecturerRouter = require('./lecturerRoute');
const studentRouter = require('./studentRoute');
const studentClassRoute = require('./studentClassRoute');
const scheduleRouter = require('./scheduleRoute');


module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/api/schedules", scheduleRouter);

    app.use("/admin", adminRouter);
    app.use("/student", studentRouter);
    app.use("/lecturer", lecturerRouter);
    app.use('/api/schedules', scheduleRouter);
    app.use("/", userRouter);
    app.use('/classes', studentClassRoute);

};