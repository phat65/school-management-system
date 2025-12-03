const authRouter = require('./authRoute');
const userRouter = require('./userRoute');
const adminRouter = require('./adminRoute');
const lecturerRouter = require('./lecturerRoute');
const studentRouter = require('./studentRoute');
const publicScheduleRouter = require('./publicScheduleRoute');
const scheduleViewRoute = require('./scheduleViewRoute');
const studentClassRoute = require('./studentClassRoute');


module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/api/public/schedules", publicScheduleRouter);

    app.use("/admin", adminRouter);
    app.use("/student", studentRouter);
    app.use("/lecturer", lecturerRouter);
    app.use('/schedule', scheduleViewRoute);
    app.use("/", userRouter);
    app.use('/classes', studentClassRoute);

};