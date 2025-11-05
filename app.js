const express = require('express');
const path = require('path');
const expressLayouts = require('express-ejs-layouts');
const registerRoutes = require('./app/routes/indexRouter');
const { sequelize, initDatabase } = require('./app/config/db');
const db = require('./app/models');

const app = express();

//Setup Ejs
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'app/views'));
app.use(expressLayouts);

//Middleware
app.use(express.urlencoded({extended:true}));
app.use('/public', express.static(path.join(__dirname, "app/public")));

//Change layouts
app.use((req, res, next) => {
    if(req.path.startsWith('/auth')) {
        app.set('layout', 'layouts/auth');
    } else {
        app.set('layout', 'layouts/index');
    }
    next();
});

//Create/Updated tables
(async () => {
    try {
        console.log('Checking database...')
        await initDatabase();

        //authenticate connection
        console.log('Connecting to MySQL...')
        await sequelize.authenticate();
        console.log('Successfully connected to the database.');

        console.log('Database is ready.')
        
    } catch(err) {
        console.error(`Error Database: `, err.message);
        process.exit(1);
    }
})();

//Routes
registerRoutes(app);

//Server running
const PORT = 8080;
app.listen(PORT, ()=>console.log(`>>>>>Server is running at http://localhost:${PORT}<<<<<`));