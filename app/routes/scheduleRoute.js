"use strict";

const express = require("express");
const router = express.Router();
const scheduleController = require("../controllers/scheduleController");

// ========== VIEW ROUTES ==========
// These will be accessed via /admin/timetable, /lecturer/timetable, /student/timetable
// Register in respective role routes (adminRoute.js, lecturerRoute.js, studentRoute.js)

// ========== API ROUTES ==========
// Base: /api/schedules

// Standard CRUD routes
router.get("/", scheduleController.listPublicSchedules);
router.get("/options/classes", scheduleController.getClassOptions);
router.post("/", scheduleController.createSchedule);
router.put("/:scheduleId", scheduleController.updateSchedule);
router.delete("/:scheduleId", scheduleController.deleteSchedule);

// Toggle status (all occurrences or single date)
router.patch("/:scheduleId/cancel", scheduleController.toggleScheduleStatus);

// Single occurrence operations
router.patch("/:scheduleId/occurrence/:date", scheduleController.editSingleOccurrence);
router.delete("/:scheduleId/occurrence/:date", scheduleController.deleteSingleOccurrence);

router.get("/", scheduleController.listPublicSchedules);
router.get("/admin/timetable", scheduleController.getAdminTimetable);

module.exports = router;