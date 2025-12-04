const express = require("express");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");
const registerRoutes = require("./app/routes/indexRoute");
const { sequelize, initDatabase } = require("./app/config/db");
const authRouter = require("./app/routes/authRoute");
const useragent = require("express-useragent");
const db = require("./app/models");


const app = express();
const cookieParser = require('cookie-parser');
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(useragent.express());
//Setup Ejs
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "app/views"));
app.use(expressLayouts);

//Middleware
app.use(express.urlencoded({ extended: true }));
// app.use('/public', express.static(path.join(__dirname, "app/public")));
app.use(express.static(path.join(__dirname, "app", "public")));
//Change layouts
app.use((req, res, next) => {
  if (req.path.startsWith("/api/auth")) {
    app.set("layout", "layouts/auth");
  } else {
    app.set("layout", "layouts/index");
  }
  next();
});
const studentRoute = require('./app/routes/studentRoute');
app.use('/management/student', studentRoute);
const adminRoute = require('./app/routes/adminRoute');
app.use('/management/admin', adminRoute);
const lecturerRoute = require('./app/routes/lecturerRoute');
app.use('/management/lecturer', lecturerRoute);



//Create/Updated tables
(async () => {
  try {
    console.log("Checking database...");
    await initDatabase();

    //authenticate connection
    console.log("Connecting to MySQL...");
    await sequelize.authenticate();
    console.log("Successfully connected to the database.");
    console.log("Database is ready.");
  } catch (err) {
    console.error(`Error Database: `, err.message);
    // process.exit(1);
  }
})();

//Routes
registerRoutes(app);

app.use("/api/auth", authRouter);

//Server running
const PORT = process.env.PORT;
app.listen(PORT, () =>
  console.log(`>>>>>Server is running at http://localhost:${PORT}<<<<<`)
);
