# group-project
management system for school

//Extension for project
npm init -y
npm install express ejs express-ejs-layouts         

npm install dotenv
npm install mysql2
npm install bootstrap
npm install sequelize sequelize-cli
npx sequelize-cli init
npm install jsonwebtoken
npm install bcryptjs
npm install express-useragent
npm install connect-ensure-login

//Create database
npm start

//Setup database
npx sequelize-cli db:migrate            
npx sequelize-cli db:seed:all 

//Setup file (.env)
--------------
PORT=8080
NODE_ENV=development
    
DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=management
DB_PORT=3306
--------------

//Run project
npm start