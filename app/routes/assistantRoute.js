const express = require('express');
const router = express.Router();
const AssistantController = require('../controllers/assistantController');

router.get('/', AssistantController.index);

module.exports = router;