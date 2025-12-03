const express = require("express");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");
const registerRoutes = require("./app/routes/indexRoute");
const { sequelize, initDatabase } = require("./app/config/db");
const authRouter = require("./app/routes/authRoute");
const studentRouter = require('./app/routes/studentRoute');
const useragent = require("express-useragent");
const db = require("./app/models");
const nodemailer = require('nodemailer');

const app = express();

// 1. Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Quan trọng để đọc dữ liệu form
app.use(useragent.express());

// 2. Setup Ejs
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "app/views"));
app.use(expressLayouts);

// 3. Static Files
app.use(express.static(path.join(__dirname, "app", "public")));

// 4. Change layouts Middleware
app.use((req, res, next) => {
  if (req.path.startsWith("/api/auth")) {
    app.set("layout", "layouts/auth");
  } else {
    // Sử dụng layout management cho các trang quản lý
    app.set("layout", "layouts/management"); 
  }
  next();
});

// ============================================================
// 5. CẤU HÌNH EMAIL
// ============================================================
const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
        user: 'buiducdien.work@gmail.com',
        pass: 'pztejypbbirhhxnr'
    }
});

// ============================================================
// Route Xử lý gửi mail (POST)
app.post('/student/send-complaint', (req, res) => {
    const { monHoc, maMonHoc, noiDung } = req.body;

    const mailOptions = {
        from: '"Hệ thống USTH" <buiducdien.work@gmail.com>',
        to: 'khuongbaoduc@gmail.com',
        subject: `[KHIẾU NẠI] Môn: ${monHoc} (${maMonHoc})`,
        text: `Nội dung: ${noiDung}`
    };

    transporter.sendMail(mailOptions, (error, info) => {
        if (error) {
            console.log("Lỗi:", error);
            // Trả về JSON báo lỗi
            return res.status(500).json({ success: false, message: 'Gửi thất bại: ' + error.message });
        } else {
            console.log('Email sent:', info.response);
            // Trả về JSON báo thành công (KHÔNG render lại trang)
            return res.json({ success: true, message: 'Đã gửi thành công!' });
        }
    });
});

// 7. Database Initialization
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

// 8. Register Routes
registerRoutes(app);
app.use("/api/auth", authRouter);
app.use('/student', studentRouter);

// 9. Server Running
const PORT = process.env.PORT || 3000;
app.listen(PORT, () =>
  console.log(`>>>>>Server is running at http://localhost:${PORT}<<<<<`)
);