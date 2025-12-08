const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');

// GET: Dashboard main page
router.get('/', AdminController.index);

// GET: Home page
router.get('/home', AdminController.index);

// GET: Department management page
router.get('/department', AdminController.getDepartment);

// GET: Assistant management page
router.get('/assistant', AdminController.getAssistant);

// GET: Lecturer management page
router.get('/lecturer', AdminController.getLecturerPage);

// GET: Change password page
router.get('/change_password', AdminController.getChangePassword);

// API ROUTES
//--ASSISTANT
// GET: Get all assistants (API)
router.get('/api/assistants', AdminController.getAssistants);

// GET: Get assistant by ID (API)
router.get('/api/assistants/:userId', AdminController.getAssistantById);

// POST: Create new assistant (API)
router.post('/api/assistants', AdminController.createAssistant);

// PUT: Update assistant (API)
router.put('/api/assistants/:userId', AdminController.updateAssistant);

// DELETE: Soft delete assistant (API)
router.delete('/api/assistants/:userId', AdminController.deleteAssistant);

//--LECTURER
// GET: Get all lecturers (API)
router.get('/api/lecturers', AdminController.getLecturers);

// GET: Get lecturer by ID (API)
router.get('/api/lecturers/:userId', AdminController.getLecturerById);

// POST: Create new lecturer (API)
router.post('/api/lecturers', AdminController.createLecturer);

// PUT: Update lecturer (API)
router.put('/api/lecturers/:userId', AdminController.updateLecturer);

// DELETE: Soft delete lecturer (API)
router.delete('/api/lecturers/:userId', AdminController.deleteLecturer);

module.exports = router;