const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');
const protect = require('../middlewares/authMiddleware');
const onlyOwnerAdmin = require('../middlewares/userurlMiddleware');


router.get('/:userId',protect,onlyOwnerAdmin('userId'), AdminController.index);
router.get('/', AdminController.index);
router.get('/account', AdminController.account);
router.get('/adminAccount', AdminController.getAdmins);
router.get('/lecturerAccount', AdminController.getLecturers);
router.get('/studentAccount', AdminController.getStudents);
router.get('/users/search', AdminController.searchUsers);
router.get('/users/:userId', AdminController.getUserById);
router.put('/users/:userId', AdminController.updateUser);
router.delete('/users/:userId', AdminController.deleteUser);
router.post('/users/:userId/restore', AdminController.restoreUser);

module.exports = router;