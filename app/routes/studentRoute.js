const express = require('express');
const router = express.Router();
const studentController = require('../controllers/studentController');
const protect = require('../middlewares/authMiddleware');
const onlyOwnerStudent= require('../middlewares/userurlMiddleware');

router.get('/:userId',protect,onlyOwnerStudent('userId'), studentController.index);

module.exports = router;