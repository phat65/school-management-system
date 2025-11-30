'use strict';

const express = require('express');
const router = express.Router();
const path = require('path');

// Render schedule page
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/schedule/index.html'));
});

module.exports = router;