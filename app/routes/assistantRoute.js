const express = require('express');
const router = express.Router();
const AssistantController = require('../controllers/assistantController');

// GET: Dashboard main page
router.get('/', AssistantController.index);

// GET: Home page
router.get('/home', AssistantController.index);

// GET: Schedule management page
router.get('/schedule', AssistantController.getSchedule);

// GET: Class management page
router.get('/class', AssistantController.getClass);

// GET: Lecturer management page
router.get('/lecturer', AssistantController.getLecturerPage);

// GET: Student management page
router.get('/student', AssistantController.getStudent);

// GET: Grade management page
router.get('/grade', AssistantController.getGrade);

// GET: Change password page
router.get('/change_password', AssistantController.getChangePassword);

// API ROUTES
// --LECTURER
// GET: Get all lecturers (API)
router.get('/api/lecturers', AssistantController.getLecturers);

// GET: Get lecturer by ID (API)
router.get('/api/lecturers/:userId', AssistantController.getLecturerById);

// --STUDENT
// GET: Get all students (API)
router.get('/api/students', AssistantController.getStudents);

// GET: Get student by ID (API)
router.get('/api/students/:userId', AssistantController.getStudentById);

// POST: Create new student (API)
router.post('/api/students', AssistantController.createStudent);

// PUT: Update student (API)
router.put('/api/students/:userId', AssistantController.updateStudent);

// DELETE: Soft delete student (API)
router.delete('/api/students/:userId', AssistantController.deleteStudent);

module.exports = router;