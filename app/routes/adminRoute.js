const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');

router.get('/', AdminController.index);
router.get('/account', AdminController.account);
router.get('/adminAccount', AdminController.getAdmins);
router.get('/lecturerAccount', AdminController.getLecturers);
router.get('/studentAccount', AdminController.getStudents);
router.get('/users/:userId', AdminController.getUserById);
router.put('/users/:userId', AdminController.updateUser);

module.exports = router;