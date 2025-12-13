const AssistantManagementRepository = require('../repositories/assistantManagementRepository');
const db = require("../models");
const { Assistants, Courses, Classes } = require('../models');

class AssistantManagementService {
    constructor() {
        this.repository = AssistantManagementRepository;
    }

    async getAllAssistants(options = {}) {
        try {
            const result = await this.repository.getAllAssistants(options);

            if (!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                };
            }

            result.data = result.data.map(user => this.formatAssistantData(user));
            return result;
        } catch (error) {
            throw new Error(`Service Error - getAllAssistants: ${error.message}`);
        }
    }

    async getAssistantById(userId) {
        try {
            const assistant = await this.repository.getAssistantById(userId);

            if (!assistant) {
                throw new Error('Assistant not found');
            }

            return {
                success: true,
                data: this.formatAssistantData(assistant)
            };
        } catch (error) {
            throw new Error(`Service Error - getAssistantById: ${error.message}`);
        }
    }

    async createAssistant(userData, assistantData) {
        try {
            // Validate required fields
            this.validateUserData(userData);
            this.validateAssistantData(assistantData);

            const newAssistant = await this.repository.createAssistant(userData, assistantData);

            return {
                success: true,
                message: 'Assistant created successfully',
                data: this.formatAssistantData(newAssistant)
            };
        } catch (error) {
            throw new Error(`Service Error - createAssistant: ${error.message}`);
        }
    }

    async updateAssistant(userId, userData = {}, assistantData = {}) {
        try {
            // Validate password if provided
            if (userData.password && userData.password.length < 8) {
                throw new Error('Password must be at least 8 characters long');
            }

            const updatedAssistant = await this.repository.updateAssistant(
                userId,
                userData,
                assistantData
            );

            return {
                success: true,
                message: 'Assistant updated successfully',
                data: this.formatAssistantData(updatedAssistant)
            };
        } catch (error) {
            throw new Error(`Service Error - updateAssistant: ${error.message}`);
        }
    }

    async deleteAssistant(userId) {
        try {
            await this.repository.deleteAssistant(userId);

            return {
                success: true,
                message: 'Assistant deleted successfully (soft delete)'
            };
        } catch (error) {
            throw new Error(`Service Error - deleteAssistant: ${error.message}`);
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

    validateAssistantData(assistantData) {
        if (!assistantData.assistant_code) {
            throw new Error('assistant_code is required');
        }
        if (!assistantData.department_id) {
            throw new Error('department_id is required');
        }
    }

    // Format data
    formatAssistantData(userData) {
        const rawAssistant = userData.Assistant || null;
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
            Assistant: rawAssistant,
            assistant: {
                assistant_code: rawAssistant?.assistant_code ?? null,
                academic_rank: rawAssistant?.academic_rank ?? null,
                degree: rawAssistant?.degree ?? null,
                office_room: rawAssistant?.office_room ?? null,
                office_hours: rawAssistant?.office_hours ?? null,
                bio: rawAssistant?.bio ?? null,
                department_id: rawAssistant?.department_id ?? null,
                department_code: rawAssistant?.department?.department_code ?? null,
                department_name: rawAssistant?.department?.department_name ?? null,
                is_active: typeof rawAssistant?.is_active === 'boolean' ? rawAssistant.is_active : (userData.is_active ?? false)
            },
            role: userData.user_role?.role?.role_name || 'assistant',
            is_active: userData.is_active,
            created_at: userData.created_at,
            updated_at: userData.updated_at
        };
    }
    // GET ALL CLASSES FOR GRADE PAGE
    async getAllClasses() {
        try {
            const classes = await db.Classes.findAll({
                attributes: {
                    include: [
                        [
                            db.sequelize.literal(`(
                                SELECT COUNT(*)
                                FROM Enrollment AS e
                                WHERE e.class_id = Classes.class_id
                                AND e.enrollment_status = 'enrolled'
                            )`),
                            "student_count"
                        ]
                    ]
                },
                include: [
                    {
                        model: db.Courses,
                        as: "course",
                        attributes: ["course_code", "course_name"]
                    },
                    {
                        model: db.Lecturers,
                        as: "lecturer",
                        include: [
                            {
                                model: db.Users,
                                as: "user",
                                attributes: ["first_name", "last_name"]
                            }
                        ]
                    }
                ],
                raw: true
            });

            return { success: true, data: classes };

        } catch (err) {
            throw new Error("Service Error - getAllClasses: " + err.message);
        }
    }

    // GRADE MANAGEMENT
    async getAllClassesForGrade(req, res) {
        try {
            const result = await assistantManagementService.getAllClasses();

            res.render("management/assistant/grade/class_list", {
                title: "Danh sách lớp",
                classes: result.data
            });
        } catch (e) {
            res.render("management/assistant/grade/class_list", {
                title: "Danh sách lớp",
                classes: [],
                message: "Error loading class list"
            });
        }
    }
    // Class Students with Grades
    async getStudentsByClassWithGrades(classId) {
        if (!classId) throw new Error("Class ID is required");
    
        const enrollments = await db.Enrollment.findAll({
          where: { class_id: classId },
          attributes: [
            "enrollment_id",
            "student_id",
            "class_id",
            "notes",
            "attendance_rate",
            "midterm_grade",
            "final_grade",
            "total_grade",
            "letter_grade",
            "gpa_value"
          ],
    
          include: [
            {
              model: db.Students,
              as: "student",
              attributes: ["user_id", "student_code"],
              include: [
                { model: db.Users, as: "user" },
                { model: db.Majors, as: "major" }
              ]
            },
            {
              model: db.Classes,
              as: "class"
            }
          ]
        });
    
        const data = enrollments.map(e => ({
          enrollment_id: e.enrollment_id,
          student_id: e.student_id,
          class_id: e.class_id,
    
          student: e.student,
          class: e.class,
    
          grades_summary: {
            midterm: e.midterm_grade ?? "",
            final: e.final_grade ?? "",
            total: e.total_grade ?? "",
            letter: e.letter_grade ?? "N/A",
            gpa: e.gpa_value ?? ""
          },
    
          notes: e.notes ?? "",
          attendance_score: e.attendance_rate
            ? Number(e.attendance_rate) * 0.2
            : 0
        }));
    
        return { success: true, data, count: data.length };
    }
    
    // IMPORT EXCEL
    async updateStudentGrades(classId, updates) {
        for (const u of updates) {
          await db.Enrollment.update(
            {
              midterm_grade: u.midterm ?? null,
              final_grade: u.final ?? null,
              total_grade: u.average ?? null,
              letter_grade: u.letter ?? null,
              gpa_value: u.gpa ?? null,
              notes: u.comment ?? null
            },
            {
              where: {
                class_id: classId,
                student_id: u.studentId
              }
            }
          );
        }
    }
    
    // UPDATE POPUP
    async updateSingleGrade(data) {
        const {
            enrollment_id,
            midterm,
            final,
            total,
            letter,
            gpa,
            notes
        } = data;
        
        const normalize = (v) => {
            if (v === undefined || v === null) return null;
            if (typeof v === "string") {
            v = v.trim();       
            if (v === "") return null;
            }
            return v;
        };
        
        
        const updateData = {
            midterm_grade: normalize(midterm),
            final_grade: normalize(final),
            total_grade: normalize(total),
            letter_grade: normalize(letter),
            gpa_value: normalize(gpa),
            notes: normalize(notes)
        };
        
        await db.Enrollment.update(updateData, {
            where: { enrollment_id }
        });
        
        return true;
    }
    async getClassesByAssistant(assistantId) {
        // Lấy thông tin assistant + department
        const assistant = await Assistants.findOne({
            where: { user_id: assistantId }
        });

        if (!assistant) {
            throw new Error("Assistant not found");
        }

        const departmentId = assistant.department_id;

        // Lấy tất cả khóa học thuộc khoa
        const courses = await Courses.findAll({
            where: { department_id: departmentId },
            attributes: ['course_id']
        });

        const courseIds = courses.map(c => c.course_id);

        // Lấy tất cả lớp thuộc những khóa học đó
        const classes = await Classes.findAll({
            where: {
                course_id: courseIds
            },
            include: [
                {
                    model: Courses,
                    as: 'course',
                    attributes: ['course_name', 'course_code']
                }
            ]
        });

        return classes;
    }
}

module.exports = new AssistantManagementService()