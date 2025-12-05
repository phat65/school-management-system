const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const scheduleController = require('../controllers/scheduleController');

router.get('/', adminController.index);
router.get('/account', adminController.account);
router.get('/timetable', scheduleController.getAdminTimetable);

module.exports = router;