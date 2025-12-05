const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');
const protect = require('../middlewares/authMiddleware');
const onlyOwnerAdmin = require('../middlewares/userurlMiddleware');
router.get('/:userId',protect,onlyOwnerAdmin('userId'), adminController.index);
router.get('/account', adminController.account);

module.exports = router;