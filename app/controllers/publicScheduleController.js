"use strict";

const { Op } = require("sequelize");
const db = require("../models");

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = "ValidationError";
  }
}

const formatDate = (value) => {
  if (!value) {
    return null;
  }

  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date.toISOString().split("T")[0];
};

const sanitizeString = (value) => {
  if (typeof value === "string") {
    return value.trim();
  }

  return value ?? null;
};

const requireString = (value, fieldName) => {
  const sanitized = sanitizeString(value);
  if (!sanitized) {
    throw new ValidationError(`${fieldName} is required`);
  }
  return sanitized;
};

const parseInteger = (value, fieldName) => {
  const parsed = Number(value);
  if (!Number.isInteger(parsed)) {
    throw new ValidationError(`${fieldName} must be an integer`);
  }
  return parsed;
};

const parseBoolean = (value) => {
  if (typeof value === "boolean") {
    return value;
  }

  if (typeof value === "string") {
    const normalized = value.trim().toLowerCase();
    if (["true", "1", "yes", "on"].includes(normalized)) {
      return true;
    }

    if (["false", "0", "no", "off"].includes(normalized)) {
      return false;
    }
  }

  return Boolean(value);
};

const normalizeTime = (value, fieldName) => {
  const sanitized = sanitizeString(value);
  if (!sanitized) {
    throw new ValidationError(`${fieldName} is required`);
  }

  const match = sanitized.match(/^([0-1]\d|2[0-3]):([0-5]\d)(?::([0-5]\d))?$/);
  if (!match) {
    throw new ValidationError(`${fieldName} must be in HH:mm format`);
  }

  return `${match[1]}:${match[2]}:${match[3] || "00"}`;
};

// const toDateValue = (value, fieldName = "date") => {
//   if (!value) {
//     return null;
//   }

//   const parsed = new Date(`${value}T00:00:00.000Z`); // Thêm .000Z để force UTC
//   if (Number.isNaN(parsed.getTime())) {
//     throw new ValidationError(`Invalid ${fieldName}`);
//   }

//   return parsed;
// };
const toDateValue = (value, fieldName = "date") => {
  if (!value) {
    return null;
  }

  // Parse theo format YYYY-MM-DD và tạo date UTC
  const parts = value.split('-');
  if (parts.length !== 3) {
    throw new ValidationError(`Invalid ${fieldName} format. Expected YYYY-MM-DD`);
  }

  const [year, month, day] = parts.map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`Invalid ${fieldName}`);
  }

  return parsed;
};

// const deriveDayOfWeekFromDate = (value) => {
//   const parsed = new Date(`${value}T00:00:00`);
//   if (Number.isNaN(parsed.getTime())) {
//     throw new ValidationError("Invalid date for day_of_week derivation");
//   }
//   const day = parsed.getDay();
//   return day === 0 ? 7 : day;
// };

const deriveDayOfWeekFromDate = (value) => {
  const parts = value.split('-');
  if (parts.length !== 3) {
    throw new ValidationError("Invalid date format for day_of_week derivation");
  }
  
  const [year, month, day] = parts.map(Number);
  const parsed = new Date(Date.UTC(year, month - 1, day, 0, 0, 0, 0));
  
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError("Invalid date for day_of_week derivation");
  }
  
  const utcDay = parsed.getUTCDay(); // Dùng getUTCDay() thay vì getDay()
  return utcDay === 0 ? 7 : utcDay;
};

const buildScheduleInclude = ({ classWhere, courseWhere } = {}) => {
  const resolvedClassWhere = classWhere && Object.keys(classWhere).length ? classWhere : undefined;
  const resolvedCourseWhere = courseWhere && Object.keys(courseWhere).length ? courseWhere : undefined;

  return [
    {
      model: db.Classes,
      as: "class",
      attributes: [
        "class_id",
        "class_code",
        "class_name",
        "class_type",
        "semester_id",
        "start_date",
        "end_date",
      ],
      where: resolvedClassWhere,
      include: [
        {
          model: db.Courses,
          as: "course",
          attributes: ["course_id", "course_code", "course_name"],
          where: resolvedCourseWhere,
          required: false,
        },
        {
          model: db.Lecturers,
          as: "lecturer",
          attributes: ["user_id", "lecturer_code"],
          include: [
            {
              model: db.Users,
              as: "user",
              attributes: ["first_name", "last_name", "full_name"],
            },
          ],
          required: false,
        },
      ],
      required: true,
    },
  ];
};

const formatScheduleRecord = (scheduleInstance) => {
  const schedule = scheduleInstance.get({ plain: true });
  const classData = schedule.class || {};
  const courseData = classData.course || {};
  const lecturerData = classData.lecturer || {};
  const lecturerUser = lecturerData.user || {};

  const instructorName =
    lecturerUser.full_name ||
    [lecturerUser.last_name, lecturerUser.first_name].filter(Boolean).join(" ").trim() ||
    lecturerData.lecturer_code ||
    "TBA";

  return {
    schedule_id: schedule.schedule_id,
    class_id: schedule.class_id,
    class_code: classData.class_code || null,
    class_name: classData.class_name || null,
    course_id: courseData.course_id || null,
    course_code: courseData.course_code || null,
    course_name: courseData.course_name || classData.class_name || "Untitled class",
    semester_id: classData.semester_id || null,
    day_of_week: schedule.day_of_week,
    start_time: schedule.start_time,
    end_time: schedule.end_time,
    effective_from: formatDate(schedule.effective_from),
    effective_to: formatDate(schedule.effective_to),
    room: schedule.room,
    building: schedule.building,
    campus: schedule.campus,
    schedule_type: schedule.schedule_type,
    is_active: schedule.is_active,
    is_online: schedule.is_online,
    online_meeting_url: schedule.online_meeting_url,
    instructor_name: instructorName,
    notes: schedule.notes,
    cancelled_dates: [],
  };
};

const getScheduleWithAssociations = (scheduleId) =>
  db.Schedules.findOne({
    where: { schedule_id: scheduleId },
    include: buildScheduleInclude(),
  });

const buildSchedulePayload = (body = {}) => {
  const classId = parseInteger(body.class_id, "class_id");
  const startTime = normalizeTime(body.start_time, "start_time");
  const endTime = normalizeTime(body.end_time, "end_time");

  if (startTime >= endTime) {
    throw new ValidationError("end_time must be after start_time");
  }

  const room = requireString(body.room, "room");
  const scheduleType = sanitizeString(body.schedule_type) || "lecture";
  const building = sanitizeString(body.building);
  const campus = sanitizeString(body.campus);
  const notes = sanitizeString(body.notes);

  const isOnline = parseBoolean(body.is_online);
  const onlineMeetingUrl = sanitizeString(body.online_meeting_url);
  if (isOnline && !onlineMeetingUrl) {
    throw new ValidationError("online_meeting_url is required when is_online is true");
  }

  const isSingleDay = parseBoolean(body.is_single_day);
  let effectiveFrom = sanitizeString(body.effective_from);
  let effectiveTo = sanitizeString(body.effective_to);
  let dayOfWeek = body.day_of_week !== undefined ? Number(body.day_of_week) : null;

  if (isSingleDay) {
    const singleDate = sanitizeString(body.single_date) || effectiveFrom || effectiveTo;
    if (!singleDate) {
      throw new ValidationError("single_date is required for single-day schedules");
    }
    effectiveFrom = singleDate;
    effectiveTo = singleDate;
    dayOfWeek = deriveDayOfWeekFromDate(singleDate);
  } else {
    if (!effectiveFrom) {
      throw new ValidationError("effective_from is required for recurring schedules");
    }
    if (!Number.isInteger(dayOfWeek)) {
      throw new ValidationError("day_of_week must be an integer between 1 and 7");
    }
    if (dayOfWeek < 1 || dayOfWeek > 7) {
      throw new ValidationError("day_of_week must be between 1 and 7");
    }

    if (effectiveTo) {
      const startDate = new Date(`${effectiveFrom}T00:00:00`);
      const endDate = new Date(`${effectiveTo}T00:00:00`);
      if (Number.isNaN(startDate.getTime()) || Number.isNaN(endDate.getTime())) {
        throw new ValidationError("Invalid effective_from/effective_to date");
      }
      if (endDate < startDate) {
        throw new ValidationError("effective_to must be on or after effective_from");
      }
    } else {
      effectiveTo = null;
    }
  }

  return {
    class_id: classId,
    day_of_week: dayOfWeek,
    start_time: startTime,
    end_time: endTime,
    effective_from: toDateValue(effectiveFrom, "effective_from"),
    effective_to: effectiveTo ? toDateValue(effectiveTo, "effective_to") : null,
    room,
    building,
    campus,
    schedule_type: scheduleType,
    is_active: body.is_active !== undefined ? parseBoolean(body.is_active) : true,
    is_online: isOnline,
    online_meeting_url: onlineMeetingUrl || null,
    notes,
  };
};

const respondWithSchedule = async (res, scheduleId, statusCode = 200) => {
  const scheduleInstance = await getScheduleWithAssociations(scheduleId);
  if (!scheduleInstance) {
    return res.status(404).json({ status: "error", message: "Schedule not found" });
  }

  return res.status(statusCode).json({ status: "success", data: formatScheduleRecord(scheduleInstance) });
};

exports.listPublicSchedules = async (req, res, next) => {
  try {
    const { month, year, classCode, classId, courseCode, semesterId, includeInactive } = req.query;

    const scheduleWhere = {};
    const classWhere = {};
    const courseWhere = {};

    if (includeInactive !== "true") {
      scheduleWhere.is_active = true;
    }

    const dateFilter = (() => {
      const numericMonth = Number(month);
      const numericYear = Number(year);

      if (
        !Number.isInteger(numericMonth) ||
        !Number.isInteger(numericYear) ||
        numericMonth < 1 ||
        numericMonth > 12 ||
        numericYear < 1900
      ) {
        return undefined;
      }

      const startOfMonth = new Date(Date.UTC(numericYear, numericMonth - 1, 1, 0, 0, 0));
      const endOfMonth = new Date(Date.UTC(numericYear, numericMonth, 0, 23, 59, 59, 999));

      return {
        [Op.and]: [
          { effective_from: { [Op.lte]: endOfMonth } },
          {
            [Op.or]: [{ effective_to: null }, { effective_to: { [Op.gte]: startOfMonth } }],
          },
        ],
      };
    })();

    if (dateFilter) {
      scheduleWhere[Op.and] = dateFilter[Op.and];
    }

    if (classCode) {
      classWhere.class_code = classCode;
    }

    if (courseCode) {
      courseWhere.course_code = courseCode;
    }

    if (classId && Number.isInteger(Number(classId))) {
      classWhere.class_id = Number(classId);
    }

    if (semesterId && Number.isInteger(Number(semesterId))) {
      classWhere.semester_id = Number(semesterId);
    }

    const schedules = await db.Schedules.findAll({
      where: scheduleWhere,
      include: buildScheduleInclude({ classWhere, courseWhere }),
      order: [
        ["day_of_week", "ASC"],
        ["start_time", "ASC"],
      ],
    });

    const formatted = schedules.map(formatScheduleRecord);

    res.json({
      status: "success",
      meta: {
        count: formatted.length,
        month: month ? Number(month) : null,
        year: year ? Number(year) : null,
      },
      data: formatted,
    });
  } catch (error) {
    next(error);
  }
};

exports.createSchedule = async (req, res, next) => {
  try {
    const payload = buildSchedulePayload(req.body);
    const created = await db.Schedules.create(payload);
    return respondWithSchedule(res, created.schedule_id, 201);
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({ status: "error", message: error.message });
    }
    return next(error);
  }
};

exports.updateSchedule = async (req, res, next) => {
  try {
    const scheduleId = Number(req.params.scheduleId);
    if (!Number.isInteger(scheduleId)) {
      return res.status(400).json({ status: "error", message: "Invalid schedule id" });
    }

    const schedule = await db.Schedules.findByPk(scheduleId);
    if (!schedule) {
      return res.status(404).json({ status: "error", message: "Schedule not found" });
    }

    const payload = buildSchedulePayload(req.body);
    await schedule.update(payload);
    return respondWithSchedule(res, scheduleId);
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({ status: "error", message: error.message });
    }
    return next(error);
  }
};

exports.deleteSchedule = async (req, res, next) => {
  try {
    const scheduleId = Number(req.params.scheduleId);
    if (!Number.isInteger(scheduleId)) {
      return res.status(400).json({ status: "error", message: "Invalid schedule id" });
    }

    const deleted = await db.Schedules.destroy({ where: { schedule_id: scheduleId } });
    if (!deleted) {
      return res.status(404).json({ status: "error", message: "Schedule not found" });
    }

    return res.json({ status: "success", message: "Schedule deleted" });
  } catch (error) {
    return next(error);
  }
};

exports.toggleScheduleStatus = async (req, res, next) => {
  try {
    const scheduleId = Number(req.params.scheduleId);
    if (!Number.isInteger(scheduleId)) {
      return res.status(400).json({ status: "error", message: "Invalid schedule id" });
    }

    const schedule = await db.Schedules.findByPk(scheduleId);
    if (!schedule) {
      return res.status(404).json({ status: "error", message: "Schedule not found" });
    }

    let nextState;
    if (Object.prototype.hasOwnProperty.call(req.body || {}, "is_active")) {
      nextState = parseBoolean(req.body.is_active);
    } else {
      nextState = !schedule.is_active;
    }

    await schedule.update({ is_active: nextState });
    return respondWithSchedule(res, scheduleId);
  } catch (error) {
    if (error instanceof ValidationError) {
      return res.status(400).json({ status: "error", message: error.message });
    }
    return next(error);
  }
};
