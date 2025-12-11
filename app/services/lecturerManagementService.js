const LecturerManagementRepository = require('../repositories/lecturerManagementRepository');
const db = require("../models");
class LecturerManagementService {
    constructor() {
        this.repository = LecturerManagementRepository;
    }

    async getAllLecturers(options = {}) {
        try {
            const result = await this.repository.getAllLecturers(options);

            if (!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                };
            }

            result.data = result.data.map(user => this.formatLecturerData(user));
            return result;
        } catch (error) {
            throw new Error(`Service Error - getAllLecturers: ${error.message}`);
        }
    }

    async getLecturersByDepartment(departmentId, options = {}) {
        try {
            const result = await this.repository.getLecturersByDepartment(departmentId, options);

            if (!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                };
            }

            result.data = result.data.map(user => this.formatLecturerData(user));
            return result;
        } catch (error) {
            throw new Error(`Service Error - getLecturersByDepartment: ${error.message}`);
        }
    }

    async getLecturerById(userId) {
        try {
            const lecturer = await this.repository.getLecturerById(userId);

            if (!lecturer) {
                throw new Error('Lecturer not found');
            }

            return {
                success: true,
                data: this.formatLecturerData(lecturer)
            };
        } catch (error) {
            throw new Error(`Service Error - getLecturerById: ${error.message}`);
        }
    }

    async createLecturer(userData, lecturerData) {
        try {
            // Validate required fields
            this.validateUserData(userData);
            this.validateLecturerData(lecturerData);

            const newLecturer = await this.repository.createLecturer(userData, lecturerData);

            return {
                success: true,
                message: 'Lecturer created successfully',
                data: this.formatLecturerData(newLecturer)
            };
        } catch (error) {
            throw new Error(`Service Error - createLecturer: ${error.message}`);
        }
    }

    async updateLecturer(userId, userData = {}, lecturerData = {}) {
        try {
            // Validate password if provided
            if (userData.password && userData.password.length < 8) {
                throw new Error('Password must be at least 8 characters long');
            }

            const updatedLecturer = await this.repository.updateLecturer(
                userId,
                userData,
                lecturerData
            );

            return {
                success: true,
                message: 'Lecturer updated successfully',
                data: this.formatLecturerData(updatedLecturer)
            };
        } catch (error) {
            throw new Error(`Service Error - updateLecturer: ${error.message}`);
        }
    }

    async deleteLecturer(userId) {
        try {
            await this.repository.deleteLecturer(userId);

            return {
                success: true,
                message: 'Lecturer deleted successfully (soft delete)'
            };
        } catch (error) {
            throw new Error(`Service Error - deleteLecturer: ${error.message}`);
        }
    }

    // Validation helpers
    validateUserData(userData) {
        if (!userData.username) throw new Error('username is required');
        if (!userData.password) throw new Error('password is required');
        if (!userData.first_name) throw new Error('first_name is required');
        if (!userData.last_name) throw new Error('last_name is required');
        if (!userData.email) throw new Error('email is required');

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(userData.email)) {
            throw new Error('Invalid email format');
        }

        // Validate password strength
        if (userData.password.length < 8) {
            throw new Error('Password must be at least 8 characters long');
        }
    }

    validateLecturerData(lecturerData) {
        if (!lecturerData.lecturer_code) {
            throw new Error('lecturer_code is required');
        }
        if (!lecturerData.department_id) {
            throw new Error('department_id is required');
        }
    }

    // Format data
    formatLecturerData(userData) {
        return {
            user_id: userData.user_id,
            username: userData.username,
            name: userData.full_name || `${userData.last_name} ${userData.first_name}`,
            first_name: userData.first_name,
            last_name: userData.last_name,
            full_name: userData.full_name,
            email: userData.email,
            date_of_birth: userData.date_of_birth,
            gender: userData.gender,
            phone: userData.phone,
            address: userData.address,
            avatar_url: userData.avatar_url,
            lecturer: {
                lecturer_code: userData.Lecturer?.lecturer_code || null,
                academic_rank: userData.Lecturer?.academic_rank || null,
                degree: userData.Lecturer?.degree || null,
                office_room: userData.Lecturer?.office_room || null,
                office_hours: userData.Lecturer?.office_hours || null,
                bio: userData.Lecturer?.bio || null,
                department_id: userData.Lecturer?.department_id || null,
                department_code: userData.Lecturer?.department?.department_code || null,
                department_name: userData.Lecturer?.department?.department_name || null,
                is_active: userData.Lecturer?.is_active || false
            },
            role: userData.user_role?.role?.role_name || 'lecturer',
            is_active: userData.is_active,
            created_at: userData.created_at,
            updated_at: userData.updated_at
        };
    }
    async getLecturerClasses(lecturerId) {
    try {
        const query = `
            SELECT 
                c.class_id,
                c.class_name,
                c.start_date,
                c.end_date,
                c.class_status,
                co.course_code,
                co.credits,
                s.semester_name
            FROM Classes c
            JOIN Courses co ON co.course_id = c.course_id
            JOIN Semesters s ON s.semester_id = c.semester_id
            WHERE c.lecturer_id = ?
        `;

        const classes = await db.sequelize.query(query, {
            replacements: [lecturerId],
            type: db.Sequelize.QueryTypes.SELECT
        });

        return classes;

    } catch (error) {
        console.error("Error in LecturerService.getLecturerClasses:", error);
        throw error;
    }
}
async getClassById(classId) {
    try {
        const query = `
            SELECT 
                c.class_id,
                c.class_name,
                c.lecturer_id,
                c.course_id,
                co.course_code,
                s.semester_name
            FROM Classes c
            JOIN Courses co ON co.course_id = c.course_id
            JOIN Semesters s ON s.semester_id = c.semester_id
            WHERE c.class_id = ?
        `;

        const result = await db.sequelize.query(query, {
            replacements: [classId],
            type: db.Sequelize.QueryTypes.SELECT
        });

        return result[0] || null;

    } catch (error) {
        console.error("Service Error - getClassById:", error);
        throw error;
    }
}
async getStudentsInClass(classId) {
    try {
        const query = `
            SELECT 
                u.user_id,
                u.first_name,
                u.last_name,
                u.full_name,
                u.date_of_birth,
                u.email,

                s.student_id,
                s.student_code,

                m.major_name,

                e.attendance_score,

                g.midterm_score AS midterm,
                g.final_score AS final,
                g.total_score AS total,
                g.letter_grade AS letter,
                g.gpa,
                g.notes
            FROM Enrollment e
            JOIN Students s ON s.student_id = e.student_id
            JOIN Users u ON u.user_id = s.user_id
            LEFT JOIN Majors m ON m.major_id = s.major_id
            LEFT JOIN Grades g ON g.enrollment_id = e.enrollment_id
            WHERE e.class_id = :class_id
        `;

        const [rows] = await db.sequelize.query(query, {
            replacements: { class_id: classId }
        });

        // Map đúng cấu trúc EJS cần
        const parsed = rows.map(r => ({
            student: {
                user: {
                    first_name: r.first_name,
                    last_name: r.last_name,
                    full_name: r.full_name,
                    date_of_birth: r.date_of_birth,
                    email: r.email,
                },
                student_code: r.student_code,
                major: {
                    major_name: r.major_name
                }
            },
            attendance_score: r.attendance_score ?? 0,
            grades_summary: {
                midterm: r.midterm ?? "",
                final: r.final ?? "",
                total: r.total ?? "",
                letter: r.letter ?? "N/A",
                gpa: r.gpa ?? ""
            },
            notes: r.notes ?? ""
        }));

        return {
            success: true,
            className: "Class " + classId,
            data: parsed
        };

    } catch (error) {
        console.error("Repository Error - getStudentsInClass:", error);
        return {
            success: false,
            message: error.message,
            data: []
        };
    }
}



async getLecturerClassStudents(classId) {
    try {
        const result = await LecturerManagementRepository.getStudentsInClass(classId);

        if (!result.success) {
            throw new Error(result.message);
        }

        return {
            success: true,
            students: result.data      
        };

    } catch (error) {
        console.error("Service Error - getLecturerClassStudents:", error);
        return { success: false, students: [] };
    }
}



}
module.exports = new LecturerManagementService();