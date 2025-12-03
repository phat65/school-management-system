const express = require('express');
const router = express.Router();
const AdminController = require('../controllers/adminController');

router.get('/', AdminController.index);
router.get('/account', AdminController.account);
router.get('/adminAccount', AdminController.getAdmins);

module.exports = router;