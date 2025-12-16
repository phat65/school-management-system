const attendanceClassRepository = require('../repositories/attendanceClassRepository');

class AttendanceClassService {
    constructor() {
        this.repository = attendanceClassRepository;
    }

    async getTodayClasses(lecturerId, dateStr) {
        try {
            if (!lecturerId) throw new Error('Lecturer ID is required');
            const classes = await this.repository.getTodayClassesByLecturer(lecturerId, dateStr);
            if (!classes || classes.length === 0) return { success: true, total: 0, data: [] };
            const formattedClasses = [];
            classes.forEach(cls => {
                const classJson = cls.toJSON ? cls.toJSON() : cls;
                const schedules = classJson.schedules || [];
                schedules.forEach(schedule => {
                    const item = this.formatSingleSchedule(classJson, schedule);
                    if (item) formattedClasses.push(item);
                });
            });
            formattedClasses.sort((a, b) => a.start_time.localeCompare(b.start_time));
            return { success: true, total: formattedClasses.length, data: formattedClasses };
        } catch (error) {
            console.error('Service Error - getTodayClasses:', error);
            throw new Error(`Service Error: ${error.message}`);
        }
    }

    async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, sessionNumber, recordedBy) {
        try {
            if (!classId || !scheduleId) throw new Error('Class ID/Schedule ID required');
            if (!Array.isArray(attendanceUpdates) || attendanceUpdates.length === 0) throw new Error('No updates provided');

            // Logic tự động tăng session
            let targetSession = sessionNumber;
            if (!targetSession || targetSession == 'null') {
                const currentMax = await this.repository.getMaxSessionNumber(classId);
                targetSession = currentMax + 1;
                console.log(`   -> New Session Created: ${targetSession}`);
            } else {
                targetSession = Number(targetSession);
            }
            
            // 1. Lưu vào bảng Attendance
            await this.repository.bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, targetSession, recordedBy);

            // 2. Tính toán lại Enrollment
            for (const update of attendanceUpdates) {
                await this.repository.updateEnrollmentAttendanceRate(classId, update.student_id);
            }
            
            return { success: true, message: 'Updated successfully & Rate recalculated', session_number: targetSession };
        } catch (error) {
            console.error('Service Error:', error);
            throw error;
        }
    }

    formatSingleSchedule(classData, schedule) {
        try {
            if (!schedule) return null;
            return {
                class_id: classData.class_id, class_code: classData.class_code, class_name: classData.class_name,
                course: classData.course, semester: classData.semester, max_capacity: classData.max_capacity,
                current_enrollment: classData.current_enrollment, class_status: classData.class_status,
                schedule_id: schedule.schedule_id, 
                start_time: schedule.start_time ? schedule.start_time.slice(0, 5) : '00:00',
                end_time: schedule.end_time ? schedule.end_time.slice(0, 5) : '00:00',
                room: schedule.room || 'N/A', day_of_week: schedule.day_of_week, session_number: schedule.session_number,
                schedules: [schedule], year: 1
            };
        } catch (error) { return null; }
    }
    formatClassData(classData) {
        try {
            const data = classData.toJSON ? classData.toJSON() : classData;
            const schedules = data.schedules || [];
            let currentSchedule = schedules.length > 0 ? schedules[0] : null;
            if (!currentSchedule) return null; 
            return this.formatSingleSchedule(data, currentSchedule);
        } catch (error) { return null; }
    }
    
    async getAllClasses(lecturerId, options) { return await this.repository.getAllClassesByLecturer(lecturerId, options); }
    async getClassAttendanceDetails(c, o) { return await this.repository.getClassWithAttendanceDetails(c, o); }
    async updateAttendance(id, s, n) { return await this.repository.updateAttendanceStatus(id, s, n); }
    async getStudentAttendanceSummary(c, s) { return await this.repository.getStudentAttendanceSummary(c, s); }
}

module.exports = new AttendanceClassService();