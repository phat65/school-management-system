const AttendanceClassRepository = require('../repositories/attendanceClassRepository');

class AttendanceClassService {
    constructor() {
        this.repository = AttendanceClassRepository;
    }

    // Lấy lớp học hôm nay
    async getTodayClasses(lecturerId) {
        try {
            if (!lecturerId) {
                throw new Error('Lecturer ID is required');
            }

            const classes = await this.repository.getTodayClassesByLecturer(lecturerId);

            if (!classes || classes.length === 0) {
                return {
                    success: true,
                    total: 0,
                    data: []
                };
            }

            const formattedClasses = classes.map(cls => this.formatClassData(cls)).filter(c => c !== null);

            return {
                success: true,
                total: formattedClasses.length,
                data: formattedClasses
            };
        } catch (error) {
            console.error('Service Error - getTodayClasses:', error);
            throw new Error(`Service Error - getTodayClasses: ${error.message}`);
        }
    }

    // Lấy tất cả lớp của giảng viên
    async getAllClasses(lecturerId, options = {}) {
        try {
            if (!lecturerId) {
                throw new Error('Lecturer ID is required');
            }

            const classes = await this.repository.getAllClassesByLecturer(lecturerId, options);

            if (!classes || classes.length === 0) {
                return {
                    success: true,
                    total: 0,
                    data: []
                };
            }

            const formattedClasses = classes.map(cls => this.formatClassData(cls)).filter(c => c !== null);

            return {
                success: true,
                total: formattedClasses.length,
                data: formattedClasses
            };
        } catch (error) {
            console.error('Service Error - getAllClasses:', error);
            throw new Error(`Service Error - getAllClasses: ${error.message}`);
        }
    }

    // Lấy chi tiết lớp với attendance
    async getClassAttendanceDetails(classId, options = {}) {
        try {
            if (!classId) {
                throw new Error('Class ID is required');
            }

            const result = await this.repository.getClassWithAttendanceDetails(classId, options);

            if (!result) {
                return {
                    success: false,
                    message: 'Class not found'
                };
            }

            return {
                success: true,
                classInfo: result.class,
                students: result.students,
                totalStudents: result.students.length
            };
        } catch (error) {
            console.error('Service Error - getClassAttendanceDetails:', error);
            throw new Error(`Service Error - getClassAttendanceDetails: ${error.message}`);
        }
    }

    // Cập nhật điểm danh
    async updateAttendance(attendanceId, status, notes = null) {
        try {
            if (!attendanceId) {
                throw new Error('Attendance ID is required');
            }

            const validStatuses = ['present', 'absent', 'late', 'pending'];
            if (!validStatuses.includes(status)) {
                throw new Error(`Invalid status. Must be one of: ${validStatuses.join(', ')}`);
            }

            const result = await this.repository.updateAttendanceStatus(attendanceId, status, notes);

            return {
                success: true,
                message: 'Attendance updated successfully',
                data: result
            };
        } catch (error) {
            console.error('Service Error - updateAttendance:', error);
            throw new Error(`Service Error - updateAttendance: ${error.message}`);
        }
    }

    // Bulk update attendance
    async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates) {
        try {
            if (!classId || !scheduleId) {
                throw new Error('Class ID and Schedule ID are required');
            }

            if (!Array.isArray(attendanceUpdates) || attendanceUpdates.length === 0) {
                throw new Error('Attendance updates must be a non-empty array');
            }

            // Validate mỗi update
            for (const update of attendanceUpdates) {
                if (!update.student_id || !update.status) {
                    throw new Error('Each update must have student_id and status');
                }

                const validStatuses = ['present', 'absent', 'late', 'pending'];
                if (!validStatuses.includes(update.status)) {
                    throw new Error(`Invalid status: ${update.status}`);
                }
            }

            await this.repository.bulkUpdateAttendance(classId, scheduleId, attendanceUpdates);

            return {
                success: true,
                message: `${attendanceUpdates.length} attendance records updated successfully`
            };
        } catch (error) {
            console.error('Service Error - bulkUpdateAttendance:', error);
            throw new Error(`Service Error - bulkUpdateAttendance: ${error.message}`);
        }
    }

    // Lấy tổng hợp điểm danh sinh viên
    async getStudentAttendanceSummary(classId, studentId) {
        try {
            if (!classId || !studentId) {
                throw new Error('Class ID and Student ID are required');
            }

            const summary = await this.repository.getStudentAttendanceSummary(classId, studentId);

            return {
                success: true,
                data: summary
            };
        } catch (error) {
            console.error('Service Error - getStudentAttendanceSummary:', error);
            throw new Error(`Service Error - getStudentAttendanceSummary: ${error.message}`);
        }
    }

    // Format class data
    formatClassData(classData) {
        try {
            const data = classData.toJSON ? classData.toJSON() : classData;

            // Lấy schedule đầu tiên (hoặc default)
            const firstSchedule = data.schedules && data.schedules.length > 0 ? data.schedules[0] : null;

            return {
                class_id: data.class_id,
                class_code: data.class_code,
                class_name: data.class_name,
                
                course: {
                    course_id: data.course?.course_id,
                    course_code: data.course?.course_code,
                    course_name: data.course?.course_name,
                    credits: data.course?.credits
                },
                
                semester: {
                    semester_id: data.semester?.semester_id,
                    semester_code: data.semester?.semester_code,
                    semester_name: data.semester?.semester_name
                },
                
                // Lấy thông tin từ schedule đầu tiên
                start_time: firstSchedule?.start_time || '09:00',
                end_time: firstSchedule?.end_time || '11:00',
                room: firstSchedule?.room || 'N/A',
                day_of_week: firstSchedule?.day_of_week || 'N/A',
                session_number: firstSchedule?.session_number || 1,
                
                schedules: data.schedules || [],
                
                max_capacity: data.max_capacity,
                current_enrollment: data.current_enrollment,
                available_slots: data.max_capacity - data.current_enrollment,
                
                class_status: data.class_status,
                start_date: data.start_date,
                end_date: data.end_date,
                
                year: this.extractYear(data.course_code) || 1,
                
                created_at: data.created_at,
                updated_at: data.updated_at
            };
        } catch (error) {
            console.error('Error formatting class data:', error);
            return null;
        }
    }

    // Extract năm học từ course code (nếu có pattern)
    extractYear(courseCode) {
        if (!courseCode) return 1;
        const match = courseCode.match(/\d+/);
        return match ? parseInt(match[0]) : 1;
    }
}

module.exports = new AttendanceClassService();