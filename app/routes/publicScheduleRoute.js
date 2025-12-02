"use strict";

const express = require("express");
const router = express.Router();
const publicScheduleController = require("../controllers/publicScheduleController");

// Standard CRUD routes
router.get("/", publicScheduleController.listPublicSchedules);
router.post("/", publicScheduleController.createSchedule);
router.put("/:scheduleId", publicScheduleController.updateSchedule);
router.delete("/:scheduleId", publicScheduleController.deleteSchedule);

// Toggle status (all occurrences or single date)
router.patch("/:scheduleId/cancel", publicScheduleController.toggleScheduleStatus);

// Single occurrence operations
router.patch("/:scheduleId/occurrence/:date", publicScheduleController.editSingleOccurrence);
router.delete("/:scheduleId/occurrence/:date", publicScheduleController.deleteSingleOccurrence);

module.exports = router;