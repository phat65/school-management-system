const authRouter = require('./authRoute');
const userRouter = require('./userRoute');
const adminRouter = require('./adminRoute');
const lecturerRouter = require('./lecturerRoute');
const studentRouter = require('./studentRoute');
const publicScheduleRouter = require('./publicScheduleRoute');
const scheduleViewRoute = require('./scheduleViewRoute');

module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/", userRouter);
    app.use("/admin", adminRouter);
    app.use("/lecturer", lecturerRouter);
    app.use("/student", studentRouter);
    app.use("/api/public/schedules", publicScheduleRouter);
    app.use('/schedule', scheduleViewRoute);
};