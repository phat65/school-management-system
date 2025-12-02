'use strict';

const express = require('express');
const router = express.Router();
const path = require('path');

/**
 * GET /schedule/admin
 * Admin schedule page with full CRUD access
 */
router.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/schedule/admin.html'));
});

/**
 * GET /schedule/lecturer
 * Lecturer schedule page (view only)
 */
router.get('/lecturer', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/schedule/lecturer.html'));
});

/**
 * GET /schedule/student
 * Student schedule page (view only)
 */
router.get('/student', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/schedule/student.html'));
});

/**
 * GET /schedule
 * Default public schedule page
 */
router.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../views/schedule/index.html'));
});

module.exports = router;