const { Op } = require('sequelize');
// ✅ SỬA 1: Đổi ClassSchedules thành Schedules để khớp với file scheduleModel.js
const { Classes, Courses, Semesters, Lecturers, Users, Schedules, Enrollment, Students, Attendance, sequelize } = require('../models');

class AttendanceClassRepository {
    async getTodayClassesByLecturer(lecturerId) {
        try {
            const today = new Date();
            const dayOfWeek = today.getDay(); 
            
            // Tạo biến ngày không có giờ để so sánh chính xác
            const todayStr = today.toISOString().split('T')[0]; // YYYY-MM-DD
            const startOfToday = new Date(today.setHours(0,0,0,0));
            const endOfToday = new Date(today.setHours(23,59,59,999));

            const classes = await Classes.findAll({
                where: { 
                    lecturer_id: lecturerId,
                    class_status: { [Op.not]: 'cancelled' }, // Không lấy lớp đã hủy hoàn toàn
                    // Check ngày bắt đầu/kết thúc của LỚP (lớp phải đang diễn ra)
                    start_date: { [Op.lte]: endOfToday }, 
                    end_date: { [Op.gte]: startOfToday }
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
                            // 1. Check đúng thứ
                            day_of_week: dayOfWeek,
                            
                            // 2. Check Schedule đang active
                            is_active: true,

                            // 3. Check ngày hôm nay nằm trong khoảng hiệu lực của SCHEDULE
                            effective_from: { [Op.lte]: endOfToday },
                            [Op.or]: [
                                { effective_to: { [Op.eq]: null } }, // Hoặc chưa kết thúc
                                { effective_to: { [Op.gte]: startOfToday } } // Hoặc ngày kết thúc >= hôm nay
                            ]
                        },
                        required: true // Chỉ lấy lớp có lịch thỏa mãn các điều kiện trên
                    }
                ],
                // ... attributes giữ nguyên
            });

            // 4. LỌC THỦ CÔNG: Check cancelled_dates (JSON)
            // Vì cancelled_dates lưu JSON array trong DB, xử lý bằng JS sẽ an toàn và dễ hơn query
            const validClasses = classes.filter(cls => {
                // Lấy ra schedule khớp với ngày hôm nay (thường chỉ có 1 cái vì đã filter ở trên)
                const todaySchedule = cls.schedules.find(s => s.day_of_week === dayOfWeek);
                
                if (!todaySchedule) return false;

                // Kiểm tra xem hôm nay có nằm trong danh sách bị hủy không
                // cancelled_dates trong model là JSON array ['2025-12-12', ...]
                if (todaySchedule.cancelled_dates && Array.isArray(todaySchedule.cancelled_dates)) {
                    if (todaySchedule.cancelled_dates.includes(todayStr)) {
                        return false; // Bỏ qua lớp này vì hôm nay bị hủy
                    }
                }
                
                return true;
            });

            return validClasses;

        } catch (error) {
            throw new Error(`Repository Error: ${error.message}`);
        }
    }


    // Lấy tất cả lớp của giảng viên (có schedule)
    async getAllClassesByLecturer(lecturerId, options = {}) {
        try {
            const { semester_id = null, class_status = null } = options;
            const whereConditions = { lecturer_id: lecturerId };

            if (semester_id) {
                whereConditions.semester_id = semester_id;
            }

            if (class_status) {
                whereConditions.class_status = class_status;
            }

            const classes = await Classes.findAll({
                where: whereConditions,
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        attributes: [
                            'course_id',
                            'course_code',
                            'course_name',
                            'credits'
                        ]
                    },
                    {
                        model: Semesters,
                        as: 'semester',
                        attributes: ['semester_id', 'semester_code', 'semester_name', 'academic_year']
                    },
                    {
                        // ✅ SỬA 3: Dùng model Schedules
                        model: Schedules,
                        as: 'schedules',
                        attributes: ['schedule_id', 'day_of_week', 'start_time', 'end_time', 'room'],
                        required: false,
                        // order trong include đôi khi gây lỗi version cũ, nên cẩn thận
                    }
                ],
                attributes: [
                    'class_id',
                    'class_code',
                    'class_name',
                    'course_id',
                    'semester_id',
                    'lecturer_id',
                    'max_capacity',
                    'current_enrollment',
                    'class_status',
                    'start_date',
                    'end_date',
                    'created_at'
                ],
                order: [['created_at', 'DESC']]
            });

            return classes;
        } catch (error) {
            throw new Error(`Repository Error - getAllClassesByLecturer: ${error.message}`);
        }
    }

    // Lấy chi tiết lớp với sinh viên và điểm danh
    async getClassWithAttendanceDetails(classId, options = {}) {
        try {
            const { scheduleId = null, sessionNumber = null } = options;

            const classData = await Classes.findOne({
                where: { class_id: classId },
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        attributes: ['course_id', 'course_code', 'course_name', 'credits']
                    },
                    {
                        model: Semesters,
                        as: 'semester',
                        attributes: ['semester_id', 'semester_code', 'semester_name', 'academic_year']
                    },
                    {
                        // ✅ SỬA 4: Dùng model Schedules
                        model: Schedules,
                        as: 'schedules',
                        attributes: ['schedule_id', 'day_of_week', 'start_time', 'end_time', 'room'],
                        // Bỏ session_number vì trong scheduleModel.js bạn gửi không thấy có cột này
                    },
                    {
                        model: Lecturers,
                        as: 'lecturer',
                        include: [{
                            model: Users,
                            as: 'user',
                            attributes: ['user_id', 'full_name', 'email', 'phone']
                        }],
                        attributes: ['user_id', 'lecturer_code', 'academic_rank']
                    }
                ]
            });

            if (!classData) {
                return null;
            }

            // Lấy danh sách sinh viên với attendance
            const whereConditions = { class_id: classId };
            const attendanceWhere = { class_id: classId };

            if (scheduleId) {
                attendanceWhere.schedule_id = scheduleId;
            }

            if (sessionNumber) {
                attendanceWhere.session_number = sessionNumber;
            }

            const enrollments = await Enrollment.findAll({
                where: whereConditions,
                include: [
                    {
                        model: Students,
                        as: 'student',
                        include: [{
                            model: Users,
                            as: 'user',
                            attributes: ['user_id', 'full_name', 'email', 'phone', 'avatar_url']
                        }],
                        attributes: ['user_id', 'student_code', 'admission_year']
                    },
                    {
                        model: Attendance,
                        as: 'attendance_all',
                        where: attendanceWhere,
                        required: false,
                        attributes: [
                            'attendance_id',
                            'schedule_id',
                            'session_number',
                            'status',
                            'check_in_time',
                            'check_out_time',
                            'notes'
                        ]
                    }
                ],
                attributes: ['enrollment_id', 'student_id', 'enrollment_status', 'enrollment_date'],
                order: [['enrollment_date', 'ASC']]
            });

            return {
                class: classData.toJSON(),
                students: enrollments
            };
        } catch (error) {
            throw new Error(`Repository Error - getClassWithAttendanceDetails: ${error.message}`);
        }
    }

    // Cập nhật status điểm danh
    async updateAttendanceStatus(attendanceId, status, notes = null) {
        const transaction = await sequelize.transaction();
        try {
            const attendance = await Attendance.findByPk(attendanceId, { transaction });

            if (!attendance) {
                throw new Error('Attendance record not found');
            }

            const updateData = { status };
            if (notes) {
                updateData.notes = notes;
            }

            if (status === 'present') {
                updateData.check_in_time = new Date();
            } else if (status === 'absent') {
                updateData.check_in_time = null;
            }

            await attendance.update(updateData, { transaction });
            await transaction.commit();

            return attendance.toJSON();
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - updateAttendanceStatus: ${error.message}`);
        }
    }

    // Bulk update attendance
    async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates) {
        const transaction = await sequelize.transaction();
        try {
            for (const update of attendanceUpdates) {
                const whereClause = { class_id: classId, student_id: update.student_id };
                // only filter by schedule_id when provided (not null/undefined/empty)
                if (scheduleId !== undefined && scheduleId !== null && String(scheduleId) !== 'null' && String(scheduleId) !== '') {
                    whereClause.schedule_id = Number(scheduleId);
                }

                await Attendance.update(
                    {
                        status: update.status,
                        notes: update.notes || null,
                        check_in_time: update.status === 'present' ? new Date() : null
                    },
                    {
                        where: whereClause,
                        transaction
                    }
                );
            }

            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - bulkUpdateAttendance: ${error.message}`);
        }
    }

    // Lấy tổng hợp điểm danh của 1 sinh viên trong lớp
    async getStudentAttendanceSummary(classId, studentId) {
        try {
            const attendances = await Attendance.findAll({
                where: {
                    class_id: classId,
                    student_id: studentId
                },
                include: [{
                    // ✅ SỬA 5: Dùng model Schedules
                    model: Schedules,
                    as: 'schedule',
                    attributes: ['schedule_id', 'day_of_week', 'start_time', 'end_time']
                }],
                attributes: ['attendance_id', 'session_number', 'status', 'check_in_time', 'created_at'],
                order: [['session_number', 'ASC']]
            });

            if (attendances.length === 0) {
                return {
                    total_sessions: 0,
                    present: 0,
                    absent: 0,
                    late: 0,
                    attendance_rate: 0,
                    details: []
                };
            }

            const summary = attendances.reduce((acc, att) => {
                switch (att.status) {
                    case 'present':
                        acc.present++;
                        break;
                    case 'absent':
                        acc.absent++;
                        break;
                    case 'late':
                        acc.late++;
                        break;
                }
                return acc;
            }, { present: 0, absent: 0, late: 0 });

            const total = attendances.length;
            const attendanceRate = ((summary.present + summary.late) / total * 100).toFixed(2);

            return {
                total_sessions: total,
                present: summary.present,
                absent: summary.absent,
                late: summary.late,
                attendance_rate: parseFloat(attendanceRate),
                details: attendances
            };
        } catch (error) {
            throw new Error(`Repository Error - getStudentAttendanceSummary: ${error.message}`);
        }
    }
}

module.exports = new AttendanceClassRepository();