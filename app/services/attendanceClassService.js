const AttendanceClassRepository = require('../repositories/attendanceClassRepository');

class AttendanceClassService {
    constructor() {
        this.repository = AttendanceClassRepository;
    }

    async getTodayClasses(lecturerId, dateStr) {
        try {
            // Validate ID 
            if (!lecturerId) throw new Error('Lecturer ID is required');
            const classes = await this.repository.getTodayClassesByLecturer(lecturerId, dateStr);
            if (!classes || classes.length === 0) {
                return { success: true, total: 0, data: [] };
            }

            const formattedClasses = classes.map(cls => this.formatClassData(cls)).filter(c => c !== null);

            return {
                success: true,
                total: formattedClasses.length,
                data: formattedClasses
            };
        } catch (error) {
            console.error('Service Error - getTodayClasses:', error);
            throw new Error(`Service Error: ${error.message}`);
        }
    }

    async bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, sessionNumber = 1) {
        try {
            if (!classId || !scheduleId) throw new Error('Class ID/Schedule ID required');
            if (!Array.isArray(attendanceUpdates) || attendanceUpdates.length === 0) throw new Error('No updates provided');
            
            await this.repository.bulkUpdateAttendance(classId, scheduleId, attendanceUpdates, sessionNumber);
            
            return { success: true, message: 'Updated successfully' };
        } catch (error) {
            console.error('Service Error:', error);
            throw error;
        }
    }

    formatClassData(classData) {
        
        try {
            const data = classData.toJSON ? classData.toJSON() : classData;
            const schedules = data.schedules || [];
            let currentSchedule = schedules.length > 0 ? schedules[0] : null;
            if (!currentSchedule) return null; 

            return {
                class_id: data.class_id,
                class_code: data.class_code,
                class_name: data.class_name,
                course: data.course,
                semester: data.semester,
                start_time: currentSchedule.start_time ? currentSchedule.start_time.slice(0, 5) : '00:00',
                end_time: currentSchedule.end_time ? currentSchedule.end_time.slice(0, 5) : '00:00',
                room: currentSchedule.room || 'N/A',
                day_of_week: currentSchedule.day_of_week,
                session_number: currentSchedule.session_number,
                schedules: [currentSchedule], 
                max_capacity: data.max_capacity,
                current_enrollment: data.current_enrollment,
                class_status: data.class_status,
                year: 1
            };
        } catch (error) { return null; }
    }
    
    
    async getAllClasses(lecturerId, options) { return await this.repository.getAllClassesByLecturer(lecturerId, options); }
    async getClassAttendanceDetails(c, o) { return await this.repository.getClassWithAttendanceDetails(c, o); }
    async updateAttendance(id, s, n) { return await this.repository.updateAttendanceStatus(id, s, n); }
    async getStudentAttendanceSummary(c, s) { return await this.repository.getStudentAttendanceSummary(c, s); }
}

module.exports = new AttendanceClassService();