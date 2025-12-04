const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const protect = require('../middlewares/authMiddleware');
router.get('/:userId',protect, adminController.index);
router.get('/account', adminController.account);

module.exports = router;