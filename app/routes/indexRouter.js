const authRouter = require('./authRouter');
const userRouter = require('./userRouter');

module.exports = function registerRoutes(app){
    app.use("/auth", authRouter);
    app.use("/", userRouter);
};