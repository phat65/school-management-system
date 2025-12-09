"use strict";

const express = require("express");
const router = express.Router();
const authMiddleware = require('../middlewares/authMiddleware');
const scheduleController = require("../controllers/scheduleController");

// ========== API ROUTES ==========
// Base URL được định nghĩa trong indexRoute là: /api/schedules

// 1. GET LIST SCHEDULES (QUAN TRỌNG NHẤT)
// Phải có authMiddleware để controller nhận diện được ai là sinh viên
router.get("/", authMiddleware, scheduleController.listPublicSchedules);

// 2. GET CLASS OPTIONS
router.get("/options/classes", authMiddleware, scheduleController.getClassOptions);

// 3. CREATE SCHEDULE
router.post("/", authMiddleware, scheduleController.createSchedule);

// 4. UPDATE SCHEDULE
router.put("/:scheduleId", authMiddleware, scheduleController.updateSchedule);

// 5. DELETE SCHEDULE
router.delete("/:scheduleId", authMiddleware, scheduleController.deleteSchedule);

// 6. TOGGLE STATUS (Cancel/Restore)
router.patch("/:scheduleId/cancel", authMiddleware, scheduleController.toggleScheduleStatus);

// 7. SINGLE OCCURRENCE OPERATIONS (Sửa/Xóa lịch lẻ)
router.patch("/:scheduleId/occurrence/:date", authMiddleware, scheduleController.editSingleOccurrence);
router.delete("/:scheduleId/occurrence/:date", authMiddleware, scheduleController.deleteSingleOccurrence);

// 8. VIEW ROUTE
router.get("/assistant/timetable", authMiddleware, scheduleController.getAssistantTimetable);

module.exports = router;