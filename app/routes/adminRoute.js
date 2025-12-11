const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const AuthMiddleware = require('../middlewares/authMiddleware');

router.use(AuthMiddleware);

// VIEW ROUTES
router.get('/', AdminController.index);
router.get('/home', AdminController.index);
router.get('/department', AdminController.getDepartment);
router.get('/assistant', AdminController.getAssistant);
router.get('/lecturer', AdminController.getLecturerPage);
router.get('/change_password', AdminController.getChangePassword);

// API ROUTES 

// Assistant
router.get('/api/assistants', AdminController.getAssistants);
router.get('/api/assistants/:userId', AdminController.getAssistantById);
router.post('/api/assistants', AdminController.createAssistant);
router.put('/api/assistants/:userId', AdminController.updateAssistant);
router.delete('/api/assistants/:userId', AdminController.deleteAssistant);

// Lecturer
router.get('/api/lecturers', AdminController.getLecturers);
router.get('/api/lecturers/:userId', AdminController.getLecturerById);
router.post('/api/lecturers', AdminController.createLecturer);
router.put('/api/lecturers/:userId', AdminController.updateLecturer);
router.delete('/api/lecturers/:userId', AdminController.deleteLecturer);

router.get('/api/departments', AdminController.getDepartmentsApi);

module.exports = router;