"use strict";

const express = require("express");
const router = express.Router();
const publicScheduleController = require("../controllers/publicScheduleController");

router.get("/", publicScheduleController.listPublicSchedules);
router.post("/", publicScheduleController.createSchedule);
router.put("/:scheduleId", publicScheduleController.updateSchedule);
router.delete("/:scheduleId", publicScheduleController.deleteSchedule);
router.patch("/:scheduleId/cancel", publicScheduleController.toggleScheduleStatus);

module.exports = router;