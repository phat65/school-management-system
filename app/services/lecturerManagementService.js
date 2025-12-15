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

    // LECTURER CLASSES & STUDENTS WITH GRADES
    async getLecturerClasses(lecturerId) {
        try {
            const query = `
                SELECT 
                    c.class_id,
                    c.class_name,
                    c.start_date,
                    c.class_code,
                    c.end_date,
                    c.class_status,
                    co.course_id,
                    co.course_code,
                    co.course_name,
                    co.credits,
                    s.semester_id,
                    s.semester_name
                FROM Classes c
                JOIN Courses co ON co.course_id = c.course_id
                JOIN Semesters s ON s.semester_id = c.semester_id
                WHERE c.lecturer_id = ?
                AND c.class_status = 'completed'
            `;

            const classes = await db.sequelize.query(query, {
                replacements: [lecturerId],
                type: db.Sequelize.QueryTypes.SELECT
            });

            return {
                success: true,
                data: classes
            };

        } catch (error) {
            console.error("Error in LecturerService.getLecturerClasses:", error);
            return {
                success: false,
                message: "Error while loading lecturer classes"
            };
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

    async getStudentsByClassWithGrades(classId, weights = {}) {
        if (!classId) throw new Error("Class ID is required");

        // ===== CLASS INFO =====
        const classQuery = `
            SELECT 
                c.class_id,
                c.class_name,
                co.course_code,
                s.semester_name
            FROM Classes c
            JOIN Courses co ON co.course_id = c.course_id
            JOIN Semesters s ON s.semester_id = c.semester_id
            WHERE c.class_id = ?
        `;

        const classResult = await db.sequelize.query(classQuery, {
            replacements: [classId],
            type: db.Sequelize.QueryTypes.SELECT
        });

        if (!classResult[0]) {
            return { success: false, message: "Class not found" };
        }

        const classInfo = {
            class_id: classResult[0].class_id,
            class_name: classResult[0].class_name,
            course_code: classResult[0].course_code,
            semester_name: classResult[0].semester_name
        };

        // ===== ENROLLMENTS =====
        const enrollments = await db.Enrollment.findAll({
            where: { class_id: classId },
            include: [
                {
                    model: db.Students,
                    as: "student",
                    attributes: ["user_id", "student_code"],
                    include: [
                        {
                            model: db.Users,
                            as: "user",
                            attributes: ["full_name", "date_of_birth"]
                        },
                        {
                            model: db.Majors,
                            as: "major",
                            attributes: ["major_name"]
                        }
                    ]
                }
            ]
        });

        // ===== BUILD STUDENT DATA (DYNAMIC COLUMNS) =====
        const students = enrollments.map(e => {
            const attendance = e.attendance_rate ?? 0;

            const student = {
                enrollment_id: e.enrollment_id,
                student_code: e.student?.student_code || "",
                full_name: e.student?.user?.full_name || "",
                date_of_birth: e.student?.user?.date_of_birth || "",
                major: e.student?.major?.major_name || "",
                attendance,
                attendance_score: attendance * 0.2
            };

            if (weights.mini !== 0)
                student.mini = e.mini_test_grade ?? "";

            if (weights.assignment !== 0)
                student.assignment = e.assignment_grade ?? "";

            if (weights.lab !== 0)
                student.labwork = e.lab_work_grade ?? "";

            if (weights.midterm !== 0)
                student.midterm = e.midterm_grade ?? "";

            if (weights.final !== 0)
                student.final = e.final_grade ?? "";

            student.total = e.total_grade ?? "";
            student.letter = e.letter_grade ?? "";
            student.gpa = e.gpa_value ?? "";
            student.notes = e.notes ?? "";

            return student;
        });

        return {
            success: true,
            class: classInfo,
            students
        };
    }

    async getGradeWeightsByClass(classId) {
        const components = await db.GradeComponents.findAll({
            where: {
                class_id: classId,
                is_active: 1
            },
            attributes: ["component_type", "weight"]
        });

        const weights = {
            attendance: 0,
            mini: 0,
            assignment: 0,
            lab: 0,
            midterm: 0,
            final: 0
        };

        components.forEach(c => {
            const w = Number(c.weight);

            switch (c.component_type) {
                case "attendance":
                    weights.attendance = w;
                    break;
                case "mini_test":
                    weights.mini = w;
                    break;
                case "assignment":
                    weights.assignment = w;
                    break;
                case "lab_work":
                    weights.lab = w;
                    break;
                case "exam_midterm":
                    weights.midterm = w;
                    break;
                case "exam_final":
                    weights.final = w;
                    break;
            }
        });

        return weights;
    }


}
module.exports = new LecturerManagementService();