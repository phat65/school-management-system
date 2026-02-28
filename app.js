const express = require("express");
const path = require("path");
const expressLayouts = require("express-ejs-layouts");
const registerRoutes = require("./app/routes/indexRoute");
const { sequelize, initDatabase } = require("./app/config/db");
const useragent = require("express-useragent");
const {consumeToasts} =require ('./app/utils/sessionToast')
const sessionMiddleware = require('./app/middlewares/sessionMiddleware');

const langRoute = require('./app/routes/langRoute'); 
const i18n = require('./app/config/i18n');
const { setupTokenCleanupJobs } = require('./app/config/cronJobs');
const emailService = require('./app/services/emailService');
// -----------------------------------------------

const app = express();
const cookieParser = require('cookie-parser');
const cors = require('cors');

app.use(cookieParser());

// Setup CORS
const corsOptions = {
    origin: (origin, callback) => {
        const allowed = process.env.ALLOWED_ORIGINS?.split(',').map(o => o.trim()) || ['http://localhost:8080'];
        
        // Allow requests with no origin (mobile apps, curl requests, etc)
        if (!origin || allowed.includes(origin)) {
            callback(null, true);
        } else {
            callback(new Error('Not allowed by CORS'));
        }
    },
    credentials: true,  // Allow cookies
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    optionsSuccessStatus: 200,
    maxAge: 86400 // 24 hours
};

app.use(cors(corsOptions));

// Email 
emailService.setExpressApp(app);

// Translate
app.use(i18n.init); 

app.use((req, res, next) => {

    const lang = req.cookies.lang || req.getLocale() || 'vi';
    
    req.setLocale(lang); 
    res.locals.__ = res.__; 
    res.locals.locale = lang; 
    
    next();
});
// --------------------------------------------------------

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(useragent.express());

// Setup Ejs
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "app/views"));
app.use(expressLayouts);

// Static files
app.use(express.static(path.join(__dirname, "app", "public")));
// Set messages empty for EJS 
app.use((req, res, next) => {
    res.locals.messages = [];
    next();
});


//Notification
app.use(sessionMiddleware);
app.use((req, res, next) => {
    res.locals.toasts = consumeToasts(req);
    next();
});

// Change layouts
app.use((req, res, next) => {
    if (req.path.startsWith("/api/auth")) {
        app.set("layout", "layouts/auth");
    } else {
        app.set("layout", "layouts/management");
    }
 next();
});


// Database
(async () => {
    try {
        console.log("Checking database...");
        await initDatabase();
        console.log("Connecting to MySQL...");
        await sequelize.authenticate();
        console.log("Successfully connected to the database.");
        
        setupTokenCleanupJobs();
    } catch (err) {
        console.error(`Error Database: `, err.message);
    }
})();

app.use('/lang', langRoute);
// -----------------------------------------------

registerRoutes(app);

// Server
const PORT = process.env.PORT;
app.listen(PORT, () =>
    console.log(`>>>>>Server is running at http://localhost:${PORT}<<<<<`)
);