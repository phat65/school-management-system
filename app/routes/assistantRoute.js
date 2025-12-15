const express = require('express');
const router = express.Router();
const AssistantController = require('../controllers/assistantController');
const AuthMiddleware = require('../middlewares/authMiddleware');
const scheduleController = require('../controllers/scheduleController');
const upload = require('../middlewares/uploadExcel');
const roleGuard = require('../middlewares/roleguard');

router.use(AuthMiddleware);
router.use(roleGuard(['assistant'], { allowAdmin: false }));

// VIEW ROUTES
router.get('/', AssistantController.index);
router.get('/home', AssistantController.index);
router.get('/schedule', AssistantController.getSchedule);
router.get('/class', AssistantController.getClass);
router.get('/lecturer', AssistantController.getLecturerPage);
router.get('/student', AssistantController.getStudent);
router.get('/grade', AssistantController.getAllClassesForGrade);
router.get('/change_password', AssistantController.getChangePassword);

// API ROUTES

// Lecturer
router.get('/api/lecturers', AssistantController.getLecturers);
router.get('/api/lecturers/:userId', AssistantController.getLecturerById);

router.get('/students/create', AssistantController.getStudentCreatePage);
router.get('/students/:userId/edit', AssistantController.getStudentEditPage);

// Student
router.get('/api/students', AssistantController.getStudents);
router.get('/api/students/:userId', AssistantController.getStudentById);
router.post('/api/students', AssistantController.createStudent);
router.put('/api/students/:userId', AssistantController.updateStudent);
router.delete('/api/students/:userId', AssistantController.deleteStudent);
router.get('/api/majors', AssistantController.getMajors);


// Class
router.get('/api/classes', AssistantController.getClasses);
router.get('/api/classes/:classId', AssistantController.getClassById);
router.post('/api/classes', AssistantController.createClass);
router.put('/api/classes/:classId', AssistantController.updateClass);
router.delete('/api/classes/:classId', AssistantController.deleteClass);
router.get('/api/classes/:classId/students', AssistantController.getStudentsInClass);
router.post('/api/classes/:classId/students', AssistantController.addStudentToClass);
router.delete('/api/classes/:classId/students/:studentId', AssistantController.removeStudentFromClass);

// Timetable
router.get('/timetable', scheduleController.getAssistantTimetable);

// Grades - Bulk update
router.post(
  '/grades/bulk-update',
  AssistantController.bulkUpdateGrades
);

// Grades - Weight update
router.post(
  '/grades/weights/update',
  AssistantController.updateGradeWeights
);

// Render score page
router.get('/:classId/grades', (req, res) => {
  AssistantController.renderGradeImportPage(req, res);
});

// Download Excel
router.get('/:classId/students/grades/export', (req, res) => {
  AssistantController.exportGradesTemplate(req, res);
});

// Upload Excel
router.post('/:classId/students/grades/import', upload.single('file'), (req, res) => {
  AssistantController.importGradesFromExcel(req, res);
});

module.exports = router;