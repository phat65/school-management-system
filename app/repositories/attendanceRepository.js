const db = require('../models');
const { Enrollment, Users, Attendance, Schedules } = db;
const { Op } = require('sequelize');

class AttendanceRepository {
  // Bulk create attendance records for a class in a transaction
  async createAttendanceBulk(classId, attendanceRecords = [], options = {}) {
    const { transaction: externalTransaction = null } = options;


    if (!classId) {
      throw new Error('Class ID is required');
    }

    // normalize classId to number for internal comparisons/queries
    const classIdNum = Number(classId);

    if (!Array.isArray(attendanceRecords) || (attendanceRecords.length === 0 && !options.create_for_all)) {
      throw new Error('attendanceRecords must be a non-empty array (or set options.create_for_all = true to create for whole class)');
    }

    const allowed = ['absent', 'present', 'late', 'excused'];
    for (const rec of attendanceRecords) {
      if (!rec.student_id) {
        throw new Error('Each attendance record must include student_id');
      }
      if (rec.status !== undefined && rec.status !== null) {
        if (!allowed.includes(rec.status)) {
          throw new Error(`Invalid status for student_id=${rec.student_id}. Must be one of ${allowed.join(', ')}`);
        }
      }
    }

    const providedStudentIds = attendanceRecords.map(r => r.student_id).filter(Boolean);

    let enrolled;
    if (options.create_for_all) {
      enrolled = await Enrollment.findAll({
        where: {
          class_id: classIdNum,
          enrollment_status: { [Op.in]: ['enrolled', 'completed'] }
        },
        attributes: ['student_id']
      });
    } else {
      enrolled = await Enrollment.findAll({
        where: {
          class_id: classIdNum,
          student_id: { [Op.in]: providedStudentIds.length ? providedStudentIds : [0] },
          enrollment_status: { [Op.in]: ['enrolled', 'completed'] }
        },
        attributes: ['student_id']
      });
    }

    const enrolledIds = enrolled.map(e => e.student_id);

    const invalid = providedStudentIds.filter(id => !enrolledIds.includes(id));
    if (invalid.length > 0) {
      throw new Error(`The following student_ids are not enrolled in class ${classId}: ${invalid.join(', ')}`);
    }

    const perRecordScheduleIds = attendanceRecords.map(r => r.schedule_id).filter(Boolean);
    const providedScheduleIds = Array.from(new Set([...perRecordScheduleIds, ...(options.schedule_id ? [options.schedule_id] : [])]));
    if (providedScheduleIds.length > 0) {
      const schedules = await Schedules.findAll({ where: { schedule_id: { [Op.in]: providedScheduleIds } }, attributes: ['schedule_id', 'class_id'] });
      const foundIds = schedules.map(s => s.schedule_id);
      const missing = providedScheduleIds.filter(id => !foundIds.includes(id));
      if (missing.length > 0) {
        throw new Error(`The following schedule_id(s) were not found: ${missing.join(', ')}`);
      }

      const mismatched = schedules.filter(s => s.class_id !== classIdNum).map(s => s.schedule_id);
      if (mismatched.length > 0) {
        throw new Error(`The following schedule_id(s) do not belong to class ${classId}: ${mismatched.join(', ')}`);
      }
    }

    let uniqueRecordedBy = Array.from(new Set(attendanceRecords.map(r => r.recorded_by).filter(Boolean)));
    if (uniqueRecordedBy.length === 0 && options.recorded_by) {
      uniqueRecordedBy = [options.recorded_by];
    }

    if (uniqueRecordedBy.length === 0) {
      throw new Error('Missing recorded_by (user id) for attendance records');
    }

    if (uniqueRecordedBy.length > 1) {
      throw new Error('All attendance records must have the same recorded_by value');
    }

    const recorderId = uniqueRecordedBy[0];
    const recorder = await db.Users.findByPk(recorderId, { attributes: ['user_id'] });
    if (!recorder) {
      throw new Error(`recorded_by user with id ${recorderId} not found`);
    }

    const now = new Date();

    const parseDateOnly = (val) => {
      if (!val) return null;
      if (val instanceof Date && !isNaN(val.getTime())) return val;
      if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
        const dt = new Date(val + 'T00:00:00');
        if (!isNaN(dt.getTime())) return dt;
      }
      const d = new Date(val);
      return isNaN(d.getTime()) ? null : d;
    };

    const formatDateLocal = (d) => {
      if (!d) return null;
      const _d = (d instanceof Date) ? d : new Date(d);
      if (isNaN(_d.getTime())) return null;
      const yyyy = _d.getFullYear();
      const mm = String(_d.getMonth() + 1).padStart(2, '0');
      const dd = String(_d.getDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    };

    const buildCheckIn = (attDate, checkTime) => {
      if (!checkTime) return null;
      if (checkTime instanceof Date && !isNaN(checkTime.getTime())) return checkTime;
      if (/^\d{2}:\d{2}(:\d{2})?$/.test(String(checkTime))) {
        const dateObject = parseDateOnly(attDate) || now;
        const dateStr = formatDateLocal(dateObject);
        const iso = `${dateStr}T${checkTime}`;
        const dt = new Date(iso);
        if (isNaN(dt.getTime())) return null;
        return dt;
      }
      const parsed = new Date(checkTime);
      return isNaN(parsed.getTime()) ? null : parsed;
    };

    let workingRecords = [...attendanceRecords];
    if (options.create_for_all) {
      const presentMap = new Map(workingRecords.map(r => [r.student_id, r]));
      const missing = enrolledIds.filter(id => !presentMap.has(id));
      for (const studentId of missing) {
        const base = { student_id: studentId };
        if (options.schedule_id !== undefined) base.schedule_id = options.schedule_id;
        if (options.session_number !== undefined) base.session_number = options.session_number;
        if (options.attendance_date !== undefined) base.attendance_date = options.attendance_date;
        if (options.notes !== undefined) base.notes = options.notes;
        workingRecords.push(base);
      }
    }

    const payloads = workingRecords.map(r => {
      const attendanceDate = parseDateOnly(r.attendance_date) || now;
      const attendanceDateStr = formatDateLocal(attendanceDate);
      const checkIn = buildCheckIn(attendanceDate, r.check_in_time) || null;

      if (r.attendance_date && !parseDateOnly(r.attendance_date)) {
        throw new Error(`Invalid attendance_date for student_id=${r.student_id}: ${r.attendance_date}`);
      }
      if (r.check_in_time && checkIn === null) {
        throw new Error(`Invalid check_in_time for student_id=${r.student_id}: ${r.check_in_time}`);
      }

      const p = {
        class_id: classId,
        student_id: r.student_id,
        schedule_id: r.schedule_id || null,
        attendance_date: attendanceDateStr,
        session_number: r.session_number !== undefined ? r.session_number : (options.session_number || null),
        check_in_time: checkIn || new Date(),
        recorded_by: r.recorded_by || recorderId,
        notes: r.notes || null
      };

      if (r.status !== undefined && r.status !== null) p.status = r.status;

      return p;
    });
    try {
      const result = await db.sequelize.transaction(async (t) => {
        const txn = externalTransaction || t;
        const updateOnDuplicate = ['status', 'check_in_time', 'notes', 'session_number', 'schedule_id', 'recorded_by', 'recorded_at'];
        const created = await Attendance.bulkCreate(payloads, {
          transaction: txn,
          returning: true,
          updateOnDuplicate
        });
        return created;
      });

      return result;
    } catch (err) {
      const Sequelize = db.Sequelize;
      if (err instanceof Sequelize.ValidationError) {
        const messages = err.errors.map(e => `${e.path || 'unknown'}: ${e.message}`).join('; ');
        throw new Error(`Validation error - ${messages}`);
      }

      if (err instanceof Sequelize.UniqueConstraintError) {
        const messages = err.errors.map(e => `${e.path || 'unknown'}: ${e.message}`).join('; ');
        throw new Error(`Unique constraint error - ${messages}`);
      }

      throw err;
    }
  }

  async updateAttendanceRecord (attendanceIdOrKeys, updateData = {}, options = {}) {
    try {
      const { transaction: externalTransaction = null } = options;

      if (!attendanceIdOrKeys) {
        throw new Error('Attendance identifier is required (attendance_id or unique keys)');
      }

      const allowed = ['status', 'check_in_time', 'notes', 'session_number', 'schedule_id', 'attendance_date', 'recorded_by'];
      const updatePayload = {};
      for (const k of Object.keys(updateData)) {
        if (allowed.includes(k)) updatePayload[k] = updateData[k];
      }

      if (Object.keys(updatePayload).length === 0) {
        throw new Error('No updatable fields provided');
      }

      if (updatePayload.status) {
        const allowedStatus = ['absent', 'present', 'late', 'excused'];
        if (!allowedStatus.includes(updatePayload.status)) {
          throw new Error(`Invalid status value: ${updatePayload.status}`);
        }
      }

      const formatDateLocal = (d) => {
        if (!d) return null;
        const _d = (d instanceof Date) ? d : new Date(d);
        if (isNaN(_d.getTime())) return null;
        const yyyy = _d.getFullYear();
        const mm = String(_d.getMonth() + 1).padStart(2, '0');
        const dd = String(_d.getDate()).padStart(2, '0');
        return `${yyyy}-${mm}-${dd}`;
      };

      const parseDateOnly = (val) => {
        if (!val) return null;
        if (val instanceof Date && !isNaN(val.getTime())) return formatDateLocal(val);
        if (/^\d{4}-\d{2}-\d{2}$/.test(String(val))) return String(val);
        const d = new Date(val);
        return isNaN(d.getTime()) ? null : formatDateLocal(d);
      };

      if (updatePayload.check_in_time) {
        const d = new Date(updatePayload.check_in_time);
        if (isNaN(d.getTime())) {
          throw new Error(`Invalid check_in_time: ${updatePayload.check_in_time}`);
        }
        updatePayload.check_in_time = d;
      }

      if (updatePayload.attendance_date) {
        const dStr = parseDateOnly(updatePayload.attendance_date);
        if (!dStr) throw new Error(`Invalid attendance_date: ${updatePayload.attendance_date}`);
        updatePayload.attendance_date = dStr;
      }

      let where = {};
      if (typeof attendanceIdOrKeys === 'number' || String(attendanceIdOrKeys).match(/^\d+$/)) {
        where.attendance_id = Number(attendanceIdOrKeys);
      } else if (typeof attendanceIdOrKeys === 'object') {
        const keys = attendanceIdOrKeys || {};
        if (!keys.class_id || !keys.student_id || (keys.attendance_date === undefined && keys.session_number === undefined)) {
          throw new Error('When updating via keys you must provide class_id, student_id and either attendance_date or session_number');
        }

        where.class_id = keys.class_id;
        where.student_id = keys.student_id;

        if (keys.attendance_date !== undefined && keys.attendance_date !== null) {
          const dStr = parseDateOnly(keys.attendance_date);
          if (!dStr) throw new Error(`Invalid attendance_date key: ${keys.attendance_date}`);
          where.attendance_date = dStr;
        }

        if (keys.session_number !== undefined && keys.session_number !== null) where.session_number = keys.session_number;
        if (keys.schedule_id !== undefined) where.schedule_id = keys.schedule_id;
      } else {
        throw new Error('Unsupported attendance identifier');
      }

      const Sequelize = db.Sequelize;

      const result = await db.sequelize.transaction(async (t) => {
        const txn = externalTransaction || t;

        const existing = await Attendance.findOne({ where, order: [['attendance_date', 'DESC'], ['attendance_id', 'DESC']], transaction: txn });
        if (!existing) {
          if (typeof attendanceIdOrKeys === 'object' && attendanceIdOrKeys) {
            const createPayload = { ...where, ...updatePayload };
            const created = await Attendance.create(createPayload, { transaction: txn });
            return created;
          }
          throw new Error('Attendance record not found');
        }

        Object.assign(existing, updatePayload);

        const saved = await existing.save({ transaction: txn });

        return saved;
      });

      return result;
    } catch (error) {
      const Sequelize = db.Sequelize;
      if (error instanceof Sequelize.ValidationError) {
        const messages = error.errors.map(e => `${e.path || 'unknown'}: ${e.message}`).join('; ');
        throw new Error(`Validation error - ${messages}`);
      }

      if (error instanceof Sequelize.UniqueConstraintError) {
        const messages = error.errors.map(e => `${e.path || 'unknown'}: ${e.message}`).join('; ');
        throw new Error(`Unique constraint error - ${messages}`);
      }

      throw new Error(`Repository Error - updateAttendanceRecord: ${error.message}`);
    }
  }
}

module.exports = AttendanceRepository;
