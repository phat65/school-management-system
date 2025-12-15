const { Op } = require('sequelize');
const { Classes, Courses, Semesters, Lecturers, Users, Schedules, Enrollment, Students, Attendance, sequelize } = require('../models');

class AttendanceClassRepository {

    // get today class by lecturer
    async getTodayClassesByLecturer(lecturerId) {
        try {
            const now = new Date();
            const todayStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' }); 
            
            // Map day of week
            const dayMap = [7, 1, 2, 3, 4, 5, 6]; 
            const currentDayOfWeek = dayMap[now.getDay()];
            const startOfDay = `${todayStr} 00:00:00`;
            const endOfDay = `${todayStr} 23:59:59`;

            const classes = await Classes.findAll({
                where: { 
                    lecturer_id: lecturerId,
                    class_status: { [Op.not]: 'cancelled' },
                },
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        attributes: ['course_id', 'course_code', 'course_name', 'credits']
                    },
                    {
                        model: Schedules,
                        as: 'schedules',
                        where: { 
                            is_active: { [Op.or]: [true, 1] }, 
                            day_of_week: currentDayOfWeek,
                            effective_from: { [Op.lte]: endOfDay },
                            [Op.or]: [
                                { effective_to: { [Op.eq]: null } }, 
                                { effective_to: { [Op.gte]: startOfDay } } 
                            ]
                        },
                        required: true 
                    }
                ],
                order: [
                    [{ model: Schedules, as: 'schedules' }, 'schedule_id', 'DESC']
                ]
            });

            // Filter for calceled classes
            const validClasses = classes.filter(cls => {
                if (!cls.schedules || cls.schedules.length === 0) return false;
                const schedule = cls.schedules[0];
                let cancelledArr = [];
                if (schedule.cancelled_dates) {
                    if (Array.isArray(schedule.cancelled_dates)) cancelledArr = schedule.cancelled_dates;
                    else if (typeof schedule.cancelled_dates === 'string') {
                        try { cancelledArr = JSON.parse(schedule.cancelled_dates); } catch(e) {}
                    }
                }
                if (cancelledArr.includes(todayStr)) return false;
                return true;
            });

            return validClasses;
        } catch (error) {
            console.error('[Repository Error]:', error);
            throw error;
        }
    }

    
    // If that sessionNumber doesn't already exist in the database -> Create. If it already exists -> Update.
    async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, sessionNumber) {
        const transaction = await sequelize.transaction();
        try {
            for (const update of attendanceUpdates) {
                const whereClause = { 
                    class_id: classId, 
                    student_id: update.student_id,
                    schedule_id: Number(scheduleId),
                    session_number: Number(sessionNumber) 
                };

                // Check existing record
                const existingRecord = await Attendance.findOne({ where: whereClause, transaction });

                const dataToSave = {
                    status: update.status,
                    notes: update.notes || null,
                    check_in_time: update.status === 'present' ? new Date() : null
                };

                if (existingRecord) {
                    // Update
                    await existingRecord.update(dataToSave, { transaction });
                } else {
                    // Create (new record)
                    await Attendance.create({
                        ...whereClause, 
                        ...dataToSave
                    }, { transaction });
                }
            }
            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - bulkUpdateAttendance: ${error.message}`);
        }
    }

    
    async getAllClassesByLecturer(lecturerId, options) { return []; }
    async getClassWithAttendanceDetails(classId, options) {return {}; }
    async updateAttendanceStatus(id, st, n) { return {}; }
    async getStudentAttendanceSummary(c, s) { return {}; }
}

module.exports = new AttendanceClassRepository();