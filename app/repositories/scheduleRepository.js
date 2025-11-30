'use strict';

const { Op } = require("sequelize");
const db = require("../models");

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

  /**
   * Find all schedules with filters
   */
  async findAll(filters = {}) {
    try {
      const { 
        scheduleWhere = {}, 
        classWhere = {}, 
        courseWhere = {},
        order = [['day_of_week', 'ASC'], ['start_time', 'ASC']]
      } = filters;

      return await db.Schedules.findAll({
        where: scheduleWhere,
        include: this._buildScheduleInclude({ classWhere, courseWhere }),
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
      const { includeInactive = false } = options;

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

      return await this.findAll({ scheduleWhere });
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
  _buildScheduleInclude({ classWhere, courseWhere } = {}) {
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
  }
}

module.exports = ScheduleRepository;