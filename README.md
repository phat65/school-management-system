# USTH — Management System (Group Project)

A simple university management system (classes, lecturers, assistants, students, grades) built with Node.js, Express and Sequelize.

## Features

- User management (lecturers, assistants, students, admin)
- Class & course management
- Attendance and grading (component-based)
- Department-scoped lecturer views and role-based APIs

## Prerequisites

- Node.js (>= 16)
- npm
- MySQL

## Environment packages (extensions)

This project uses several npm packages.

- `express`, `ejs`, `express-ejs-layouts` — web framework and EJS templating/layouts.
- `nodemon` — dev environment.
- `exceljs` — import grades to local format excel file.
- `multer` — upload file.
- `i18n` — translate English/Vietnamese.
- `dotenv` — load environment variables from `.env`.
- `mysql2` — MySQL driver for Sequelize.
- `bootstrap` — frontend UI framework.
- `sequelize`, `sequelize-cli` — ORM and CLI for migrations/seeders.
- `jsonwebtoken` — JWT support for API authentication.
- `bcryptjs` — password hashing.
- `express-useragent` — parse user-agent strings (optional analytics/UX).
- `connect-ensure-login` — middleware to protect routes (login-required helpers).
- `cookie-parser` — parse cookies.
- `express-session` — session middleware for server-side sessions.
- `node-cron` — automatic delete exprired tokens.

Install them together with:

```bash
npm init -y
```
Replace in package.json
```bash
"scripts": {
    "test": "echo \"Error: no test specified\" && exit 1"
  },

to

"scripts": {
    "start": "node app.js",
    "dev": "nodemon app.js"
  }
```

```bash
npm install express ejs express-ejs-layouts nodemon exceljs multer i18n dotenv mysql2 bootstrap sequelize sequelize-cli jsonwebtoken bcryptjs express-useragent connect-ensure-login cookie-parser express-session node-cron
```
If you want to setup dev environment
```bash
npm install -D nodemon
```

## Quick Setup

1. Clone the repository and install dependencies:

```bash
git clone <git@github.com:Hoangvu2911/school-management-system.git>
cd groupProject
npm install
```

2. Create a MySQL database and update environment variables in `.env` (see example below).

3. Run migrations and seeders:
```bash
# create database
npm start
# out state by ctrl + c and set up migrate, seeder
```

```bash
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
```

4. Start the app:

```bash
npm start
# then open http://localhost:8080 in your browser
```

If your environment requires a brief initial run of the server before migrations (some setups create runtime files on first launch), you can start the server once, stop it, then run migrations:

```bash
# start the server briefly so any runtime initialization can happen
npm start
# stop the server with Ctrl+C when ready
# then run migrations and seeders
npx sequelize-cli db:migrate
npx sequelize-cli db:seed:all
```

Otherwise, running migrations before starting the server is the recommended flow.

## Environment (.env) example

Create a `.env` file at project root with the following values (edit as needed):

```ini
PORT=8080
NODE_ENV=development

DB_HOST=localhost
DB_USER=root
DB_PASS=
DB_NAME=management
DB_PORT=3306

JWT_SECRET=your_jwt_secret
```

## Useful Commands

- Run migrations: `npx sequelize-cli db:migrate`
- Revert migrations: `npx sequelize-cli db:migrate:undo:all`
- Run all seeders: `npx sequelize-cli db:seed:all`
- Undo all seeders: `npx sequelize-cli db:seed:undo:all`
- Start dev server: `npm start`

## License

This project is for educational purposes.