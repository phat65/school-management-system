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

// -----------------LECTURER
// GET: Get all lecturers (API)
router.get('/api/lecturers', AssistantController.getLecturers);

// GET: Get lecturer by ID (API)
router.get('/api/lecturers/:userId', AssistantController.getLecturerById);

// ----------------STUDENT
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

// ----------------CLASS
// GET: Get all classes in department
router.get('/api/classes', AssistantController.getClasses);

// GET: Get class by ID
router.get('/api/classes/:classId', AssistantController.getClassById);

// POST: Create new class
router.post('/api/classes', AssistantController.createClass);

// PUT: Update class
router.put('/api/classes/:classId', AssistantController.updateClass);

// DELETE: Delete class (soft delete - change status to cancelled)
router.delete('/api/classes/:classId', AssistantController.deleteClass);

// GET: Get all students in a class
router.get('/api/classes/:classId/students', AssistantController.getStudentsInClass);

// POST: Add student to class (enrollment)
router.post('/api/classes/:classId/students', AssistantController.addStudentToClass);

// DELETE: Remove student from class
router.delete('/api/classes/:classId/students/:studentId', AssistantController.removeStudentFromClass);

module.exports = router;