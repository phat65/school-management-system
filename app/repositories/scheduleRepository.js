'use strict';

const { Op } = require("sequelize");
const db = require("../models");
const { lecturer } = require("../config/navigation");

class ScheduleRepository {
  /**
   * Find schedule by ID with associations
   */
  async findById(scheduleId, includeOptions = {}) {
    try {
      const { classWhere, courseWhere } = includeOptions;
      
      return await db.Schedules.findOne({
        where: { schedule_id: scheduleId },
        include: this._buildScheduleInclude({ classWhere, courseWhere }),
      });
    } catch (error) {
      throw new Error(`Repository Error - findById: ${error.message}`);
    }
  }

  async getAllClassesSimple() {
    try {
      // Sắp xếp theo code cho dễ tìm
      return await db.Classes.findAll({
        attributes: ['class_id', 'class_code', 'class_name'],
        where: {
            // Có thể thêm điều kiện class_status: 'planning' hoặc 'active' nếu cần
            // class_status: { [Op.ne]: 'finished' } 
        },
        order: [['class_code', 'ASC']]
      });
    } catch (error) {
      throw new Error(`Repository Error - getAllClassesSimple: ${error.message}`);
    }
  }

  async findConflict(criteria) {
    try {
      const { 
        room, 
        day_of_week, 
        start_time, 
        end_time, 
        effective_from, 
        effective_to,
        excludeScheduleId // ID của lịch hiện tại (để tránh tự so sánh với chính mình khi Edit)
      } = criteria;

      const whereClause = {
        is_active: true, // Chỉ check với các lịch đang hoạt động
        room: room,
        day_of_week: day_of_week,
        
        // 1. LOGIC TRÙNG GIỜ (Time Overlap)
        // (Start A < End B) AND (End A > Start B)
        [Op.and]: [
          { start_time: { [Op.lt]: end_time } },
          { end_time: { [Op.gt]: start_time } }
        ],

        // 2. LOGIC TRÙNG KHOẢNG NGÀY (Date Range Overlap)
        // (From A <= To B) AND (To A >= From B)
        effective_from: { [Op.lte]: effective_to },
        
        // Xử lý trường hợp effective_to null (vô thời hạn)
        // Nếu DB của bạn effective_to cho phép null, logic sẽ phức tạp hơn chút.
        // Ở đây giả định effective_to luôn có giá trị (do Service đã xử lý logic Single Day)
        effective_to: { [Op.gte]: effective_from }
      };

      // Nếu đang Edit, phải loại trừ chính lịch này ra
      if (excludeScheduleId) {
        whereClause.schedule_id = { [Op.ne]: excludeScheduleId };
      }

      return await db.Schedules.findOne({
        where: whereClause,
        attributes: ['schedule_id', 'class_id', 'start_time', 'end_time', 'cancelled_dates',], // Lấy ít info thôi
        include: [
            { model: db.Classes, as: 'class', attributes: ['class_code', 'class_name'] } // Để hiện thông báo lỗi chi tiết
        ]
      });
    } catch (error) {
      throw new Error(`Repository Error - findConflict: ${error.message}`);
    }
  }

  /**
   * Find all schedules with filters
   */
  async findAll(filters = {}) {
    try {
      const { 
        scheduleWhere = {}, 
        classWhere = {}, 
        courseWhere = {},
        studentId = null,
        lecturerId = null,
        order = [['day_of_week', 'ASC'], ['start_time', 'ASC']]
      } = filters;

      const includeOptions = this._buildScheduleInclude({ 
          classWhere, 
          courseWhere, 
          studentId,
          lecturerId
      });

      return await db.Schedules.findAll({
        where: scheduleWhere,
        include: includeOptions,
        order,
      });
    } catch (error) {
      throw new Error(`Repository Error - findAll: ${error.message}`);
    }
  }

  /**
   * Create new schedule
   */
  async create(scheduleData) {
    try {
      return await db.Schedules.create(scheduleData);
    } catch (error) {
      throw new Error(`Repository Error - create: ${error.message}`);
    }
  }

  /**
   * Update schedule
   */
  async update(scheduleId, scheduleData) {
    try {
      const schedule = await db.Schedules.findByPk(scheduleId);
      if (!schedule) {
        return null;
      }
      return await schedule.update(scheduleData);
    } catch (error) {
      throw new Error(`Repository Error - update: ${error.message}`);
    }
  }

  /**
   * Delete schedule
   */
  async delete(scheduleId) {
    try {
      return await db.Schedules.destroy({ 
        where: { schedule_id: scheduleId } 
      });
    } catch (error) {
      throw new Error(`Repository Error - delete: ${error.message}`);
    }
  }

  /**
   * Find schedules by month/year
   */
  async findByMonthYear(month, year, options = {}) {
    try {
      const { includeInactive = false, studentId, lecturerId } = options;

      const scheduleWhere = {};
      
      if (!includeInactive) {
        scheduleWhere.is_active = true;
      }

      // Build date filter
      const startOfMonth = new Date(Date.UTC(year, month - 1, 1, 0, 0, 0));
      const endOfMonth = new Date(Date.UTC(year, month, 0, 23, 59, 59, 999));

      scheduleWhere[Op.and] = [
        { effective_from: { [Op.lte]: endOfMonth } },
        {
          [Op.or]: [
            { effective_to: null }, 
            { effective_to: { [Op.gte]: startOfMonth } }
          ],
        },
      ];

      return await this.findAll({ 
        scheduleWhere,
        studentId,
        lecturerId
      });
    } catch (error) {
      throw new Error(`Repository Error - findByMonthYear: ${error.message}`);
    }
  }

  /**
   * Find schedules by class ID
   */
  async findByClassId(classId, options = {}) {
    try {
      const classWhere = { class_id: classId };
      return await this.findAll({ classWhere, ...options });
    } catch (error) {
      throw new Error(`Repository Error - findByClassId: ${error.message}`);
    }
  }

  /**
   * Check schedule exists
   */
  async exists(scheduleId) {
    try {
      const count = await db.Schedules.count({
        where: { schedule_id: scheduleId }
      });
      return count > 0;
    } catch (error) {
      throw new Error(`Repository Error - exists: ${error.message}`);
    }
  }

  /**
   * Build include options for associations
   * @private
   */
  _buildScheduleInclude({ classWhere, courseWhere, studentId, lecturerId } = {}) {
    const resolvedClassWhere = classWhere && Object.keys(classWhere).length ? classWhere : undefined;
    const resolvedCourseWhere = courseWhere && Object.keys(courseWhere).length ? courseWhere : undefined;
    // 1. Cấu hình Include cho Lecturer
    const lecturerInclude = {
        model: db.Lecturers,
        as: "lecturer",
        attributes: ["user_id", "lecturer_code"],
        include: [{ model: db.Users, as: "user", attributes: ["full_name"] }],
        required: false, // Mặc định: Lấy schedule kể cả khi chưa có giảng viên (hoặc lấy tất cả)
    };
    // LOGIC LỌC: Nếu có lecturerId -> Thêm điều kiện WHERE và đổi thành Inner Join
    if (lecturerId) {
        lecturerInclude.where = { user_id: lecturerId };
        lecturerInclude.required = true; 
    }
    // 2. Cấu hình Include cho Class
    const classInclude = {
        model: db.Classes,
        as: "class",
        attributes: ["class_id", "class_code", "class_name", "class_type", "semester_id"],
        where: resolvedClassWhere,
        required: true, 
        include: [
          {
            model: db.Courses,
            as: "course",
            attributes: ["course_id", "course_code", "course_name"],
            where: resolvedCourseWhere,
            required: false,
          },
          lecturerInclude, 
        ],
    };
    // 3. Logic lọc cho Student (Giữ nguyên của bạn)
    if (studentId) {
        classInclude.include.push({
            model: db.Enrollment, 
            as: 'enrollment',
            attributes: [], 
            where: { 
                student_id: studentId,
                enrollment_status: 'enrolled' 
            },
            required: true 
        });
    }
    return [classInclude];
  }
}

module.exports = ScheduleRepository;