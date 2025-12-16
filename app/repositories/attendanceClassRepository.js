const { Op } = require('sequelize');
const { Classes, Courses, Semesters, Lecturers, Users, Schedules, Enrollment, Students, Attendance, sequelize } = require('../models');

class AttendanceClassRepository {

    // Get today classes by lecturer (Filter cancelled/deleted strictly)
    async getTodayClassesByLecturer(lecturerId, targetDateStr) {
        try {
            let dateObj;
            if (targetDateStr) {
                dateObj = new Date(targetDateStr);
            } else {
                const now = new Date();
                targetDateStr = now.toLocaleDateString('en-CA', { timeZone: 'Asia/Ho_Chi_Minh' });
                dateObj = new Date(targetDateStr);
            }
            const targetISO = dateObj.toISOString().split('T')[0]; 

            const dayMap = [7, 1, 2, 3, 4, 5, 6]; 
            const currentDayOfWeek = dayMap[dateObj.getDay()];

            const startOfDay = `${targetISO} 00:00:00`;
            const endOfDay = `${targetISO} 23:59:59`;

            // 2. Query Database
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
                            // filter Soft Delete all schedule (is_active = 0)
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

            // 3. check cancelled schedule and Deleted
            const validClasses = classes.filter(cls => {
                if (!cls.schedules || cls.schedules.length === 0) return false;
                const schedule = cls.schedules[0];

                if (!schedule.is_active) return false;

                // --- take schedule cancelled (Cancelled) ---
                let cancelledArr = [];
                if (schedule.cancelled_dates) {
                    if (Array.isArray(schedule.cancelled_dates)) cancelledArr = schedule.cancelled_dates;
                    else if (typeof schedule.cancelled_dates === 'string') {
                        try { cancelledArr = JSON.parse(schedule.cancelled_dates); } catch(e) {}
                    }
                }

                // --- take schedule deleted ---
                let deletedArr = [];
                if (schedule.deleted_dates) {
                    if (Array.isArray(schedule.deleted_dates)) deletedArr = schedule.deleted_dates;
                    else if (typeof schedule.deleted_dates === 'string') {
                        try { deletedArr = JSON.parse(schedule.deleted_dates); } catch(e) {}
                    }
                }

                // --- check logic  ---
                const isMatchingDate = (dateList) => {
                    return dateList.some(d => {
                        if (!d) return false;
                        try {
                            const dStr = (d instanceof Date) ? d.toISOString() : new Date(d).toISOString();
                            return dStr.split('T')[0] === targetISO;
                        } catch (e) { return false; }
                    });
                };

                if (isMatchingDate(cancelledArr) || isMatchingDate(deletedArr)) {
                    return false; 
                }

                return true; 
            });

            return validClasses;

        } catch (error) {
            console.error('[Repository Error]:', error);
            throw error;
        }
    }

    // Bulk Upsert Attendance
    async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, sessionNumber, recordedBy) {
        const transaction = await sequelize.transaction();
        try {
            const today = new Date();
            for (const update of attendanceUpdates) {
                const whereClause = { 
                    class_id: classId, 
                    student_id: update.student_id,
                    session_number: Number(sessionNumber) 
                };

                const existingRecord = await Attendance.findOne({ where: whereClause, transaction });

                const dataToSave = {
                    status: update.status,
                    notes: update.notes || null,
                    check_in_time: update.status === 'present' ? new Date() : null,
                    recorded_by: recordedBy
                };

                if (existingRecord) {
                    await existingRecord.update(dataToSave, { transaction });
                } else {
                    await Attendance.create({
                        ...whereClause, 
                        ...dataToSave,
                        schedule_id: Number(scheduleId), 
                        attendance_date: today,
                        recorded_by: recordedBy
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
    
    // Calculate attendance rate
    async updateEnrollmentAttendanceRate(classId, studentId) {
        try {
            const enrollment = await Enrollment.findOne({
                where: { class_id: classId, student_id: studentId }
            });

            if (!enrollment || !enrollment.total_sessions || enrollment.total_sessions === 0) {
                console.log(`⚠️ Skip calc for Std ${studentId}: Total sessions invalid`);
                return;
            }

            const attendanceRecords = await Attendance.findAll({
                where: {
                    class_id: classId,
                    student_id: studentId
                },
                attributes: ['status'] 
            });

            let weightedScore = 0; 
            let excusedCount = 0;

            attendanceRecords.forEach(record => {
                const st = record.status;
                if (st === 'present') {
                    weightedScore += 1;
                } else if (st === 'excused') { 
                    weightedScore += 1;
                    excusedCount += 1;
                } else if (st === 'late') {
                    weightedScore += 0.5;
                } 
            });

            let rate = (weightedScore / enrollment.total_sessions) * 100;
            rate = Math.round(rate * 100) / 100; 
            if (rate > 100) rate = 100;

            let isPassed = true;
            let note = enrollment.notes || ''; 

            if (excusedCount > 4) {
                isPassed = false;
                if (!note.includes('[BAN: >4 Excused]')) note += ' [BAN: >4 Excused]';
            } else if (rate < 70) {
                isPassed = false;
                if (!note.includes('[BAN: <70% Rate]')) note += ' [BAN: <70% Rate]';
            } else {
                isPassed = true; 
                note = note.replace(' [BAN: >4 Excused]', '').replace(' [BAN: <70% Rate]', '');
            }

            await enrollment.update({ 
                attendance_rate: rate,
                attended_sessions: weightedScore, 
                is_passed: isPassed,
                notes: note.trim()
            });
            
        } catch (error) {
            console.error('Repo Error - updateEnrollmentAttendanceRate:', error);
        }
    }

    async getMaxSessionNumber(classId) {
        try {
            const maxSession = await Attendance.max('session_number', { 
                where: { class_id: classId } 
            });
            return (maxSession && !isNaN(maxSession)) ? Number(maxSession) : 0;
        } catch (error) {
            console.error("Repo Error - getMaxSessionNumber:", error);
            return 0;
        }
    }

    async getAllClassesByLecturer(lecturerId, options) { return []; }
    async getClassWithAttendanceDetails(classId, options) { return {}; }
    async updateAttendanceStatus(id, st, n) { return {}; }
    async getStudentAttendanceSummary(c, s) { return {}; }
}

module.exports = new AttendanceClassRepository();