'use strict';

const navigation = require('../config/navigation');
const LecturerManagementService = require('../services/lecturerManagementService');
const StudentDepartmentManagementService = require('../services/studentDepartmentManagementService');
const ClassService = require('../services/classService');
const db = require("../models"); 
const ExcelJS = require('exceljs');
const assistantManagementService = require("../services/assistantManagementService");

class AssistantController {
    constructor() {
        this.lecturerService = LecturerManagementService;
        this.studentService = StudentDepartmentManagementService;
        this.classService = ClassService;
    }

    index = (req, res) => {
        res.render('management/assistant/index', {
            layout: 'layouts/management',
            title: 'Assistant Dashboard',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user || {
                name: 'Assistant User',
                avatar: '/images/avatar_default.png',
                roleKey: 'assistant',
                roleText: 'Assistant Department'
            }
        });
    }

    getSchedule = (req, res) => {
        res.render('management/assistant/timetable', {
            layout: 'layouts/management',
            pageJS: '/js/modules/common/timetable.js', 
            pageCSS: '/css/modules/management/common/_timetable.css',
            title: 'Schedule Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getClass = (req, res) => {
        res.render('management/assistant/classes', {
            layout: 'layouts/management',
            title: 'Class Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getLecturerPage = (req, res) => {
        res.render('management/assistant/lecturer', {
            layout: 'layouts/management',
            pageJS: '/js/modules/assistant/lecturer.js', 
            pageCSS: '/css/modules/management/assistant/lecturer.css',
            title: 'Lecturer Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getStudent = (req, res) => {
        res.render('management/assistant/student', {
            layout: 'layouts/management',
            title: 'Student Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            pageCSS: '/css/modules/management/assistant/studentmanage.css',
            pageJS: '/js/modules/assistant/studentmanage.js',
            user: req.user
        });
    }

    getStudentCreatePage = (req, res) => {
        res.render('management/assistant/student_create', {
            layout: 'layouts/management',
            title: 'Create Student',
            role: 'assistant',
            navItems: navigation.assistant,
            pageCSS: '/css/modules/management/assistant/studentCreate.css',
            pageJS: '/js/modules/assistant/studentCreate.js',
            user: req.user
            });
    }

    getStudentEditPage = (req, res) => {
        res.render('management/assistant/student_edit', {
            layout: 'layouts/management',
            title: 'Edit Student',
            role: 'assistant',
            navItems: navigation.assistant,
            pageCSS: '/css/modules/management/assistant/studentEdit.css',
            pageJS: '/js/modules/assistant/studentEdit.js',
            user: req.user
        });
    }
  

    getGrade = (req, res) => {
        res.render('management/assistant/grade', {
            layout: 'layouts/management',
            title: 'Grade Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getChangePassword = (req, res) => {
        res.render('components/change_password', {
            layout: 'layouts/management',
            title: 'Change Password',
            pageJS: '/js/components/change_password.js',
            pageCSS: '/css/modules/auth/change_password.css',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }
    // GET /assistant/api/majors
    getMajors = async (req, res) => {
    try {
        const departmentId = req.user?.Assistant?.department_id;
        if (!departmentId) {
        return res.status(403).json({
            success: false,
            message: 'Department information not found'
        });
        }

        const majors = await db.Majors.findAll({
        where: {
            department_id: departmentId,
            is_active: true
        },
        attributes: [
            'major_id',
            'major_code',
            'major_name',
            'degree_type'
        ],
        order: [['major_name', 'ASC']]
        });

        return res.status(200).json({
        success: true,
        data: majors
        });

    } catch (err) {
        console.error('getMajors error:', err);
        return res.status(500).json({
        success: false,
        message: 'Internal server error'
        });
    }
    };


    getLecturers = async (req, res) => {
        try {
            const departmentId = req.user?.Assistant?.department_id || null;

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const { page, limit, search, is_active, academic_rank } = req.query;
            const options = {
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20,
                search: search || null,
                is_active: is_active !== undefined ? is_active === 'true' : null,
                academic_rank: academic_rank || null
            };

            const result = await this.lecturerService.getLecturersByDepartment(
                departmentId,
                options
            );
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getLecturers:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    getLecturerById = async (req, res) => {
        try {
            const userId = parseInt(req.params.userId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.lecturerService.getLecturerById(userId);

            if (result.data.lecturer.department_id !== departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied. Lecturer does not belong to your department'
                });
            }

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getLecturerById:', error);
            
            if (error.message.includes('not found')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    getStudents = async (req, res) => {
        try {
            const departmentId = req.user?.Assistant?.department_id;
    

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const { 
                page, 
                limit, 
                search, 
                major_id, 
                major_code,
                admission_year, 
                student_status,
                is_active 
            } = req.query;

            const options = {
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20,
                search: search || null,
                major_id: major_id ? parseInt(major_id) : null,
                major_code: major_code || null,                       
                admission_year: admission_year ? parseInt(admission_year) : null,
                student_status: student_status || null,
                is_active: is_active !== undefined ? is_active === 'true' : null
            };

            const result = await this.studentService.getStudentsByDepartment(
                departmentId,
                options
            );
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getStudents:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    getStudentById = async (req, res) => {
        try {
            const userId = parseInt(req.params.userId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.studentService.getStudentById(
                userId,
                departmentId
            );
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getStudentById:', error);
            
            if (error.message.includes('not found')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    createStudent = async (req, res) => {
        try {
            const departmentId = req.user?.Assistant?.department_id;

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const { userData, studentData } = req.body;

            if (!userData || !studentData) {
                return res.status(400).json({
                    success: false,
                    message: 'userData and studentData are required'
                });
            }

            const result = await this.studentService.createStudent(
                userData,
                studentData,
                departmentId
            );
            return res.status(201).json(result);
        } catch (error) {
            console.error('Controller Error - createStudent:', error);

            if (error.message.includes('required') || 
                error.message.includes('Invalid') ||
                error.message.includes('already exists') ||
                error.message.includes('does not belong')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    updateStudent = async (req, res) => {
        try {
            const userId = parseInt(req.params.userId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const { userData = {}, studentData = {} } = req.body;

            if (Object.keys(userData).length === 0 && Object.keys(studentData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No update data provided'
                });
            }

            const result = await this.studentService.updateStudent(
                userId,
                userData,
                studentData,
                departmentId
            );
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - updateStudent:', error);

            if (error.message.includes('not found') || 
                error.message.includes('does not belong')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            if (error.message.includes('required') || 
                error.message.includes('Invalid') ||
                error.message.includes('already exists')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    deleteStudent = async (req, res) => {
        try {
            const userId = parseInt(req.params.userId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.studentService.deleteStudent(
                userId,
                departmentId
            );
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - deleteStudent:', error);

            if (error.message.includes('not found') || 
                error.message.includes('does not belong')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            if (error.message.includes('Cannot delete') ||
                error.message.includes('active enrollments')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    getClasses = async (req, res) => {
        try {
            const departmentId = req.user?.Assistant?.department_id;

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const {
                page,
                limit,
                search,
                semester_id,
                lecturer_id,
                class_status,
                course_id
            } = req.query;

            const options = {
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20,
                search: search || null,
                semester_id: semester_id ? parseInt(semester_id) : null,
                lecturer_id: lecturer_id ? parseInt(lecturer_id) : null,
                class_status: class_status || null,
                course_id: course_id ? parseInt(course_id) : null
            };

            const result = await this.classService.getClassesByDepartment(
                departmentId,
                options
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getClasses:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    getClassById = async (req, res) => {
        try {
            const classId = parseInt(req.params.classId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!classId || isNaN(classId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.classService.getClassById(
                classId,
                departmentId
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getClassById:', error);

            if (error.message.includes('not found') || 
                error.message.includes('Access denied')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    createClass = async (req, res) => {
        try {
            const departmentId = req.user?.Assistant?.department_id;
            const createdBy = req.user?.user_id;

            if (!departmentId || !createdBy) {
                return res.status(403).json({
                    success: false,
                    message: 'Authentication information not found'
                });
            }

            const classData = req.body;

            if (!classData || Object.keys(classData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'Class data is required'
                });
            }

            const result = await this.classService.createClass(
                classData,
                createdBy,
                departmentId
            );

            return res.status(201).json(result);
        } catch (error) {
            console.error('Controller Error - createClass:', error);

            if (error.message.includes('required') ||
                error.message.includes('Invalid') ||
                error.message.includes('already exists') ||
                error.message.includes('does not belong')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    updateClass = async (req, res) => {
        try {
            const classId = parseInt(req.params.classId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!classId || isNaN(classId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const classData = req.body;

            if (!classData || Object.keys(classData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No update data provided'
                });
            }

            const result = await this.classService.updateClass(
                classId,
                classData,
                departmentId
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - updateClass:', error);

            if (error.message.includes('not found') ||
                error.message.includes('Access denied')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            if (error.message.includes('Invalid') ||
                error.message.includes('already exists') ||
                error.message.includes('Cannot reduce')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    deleteClass = async (req, res) => {
        try {
            const classId = parseInt(req.params.classId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!classId || isNaN(classId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.classService.deleteClass(
                classId,
                departmentId
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - deleteClass:', error);

            if (error.message.includes('not found') ||
                error.message.includes('Access denied')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            if (error.message.includes('Cannot delete')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    addStudentToClass = async (req, res) => {
        try {
            const classId = parseInt(req.params.classId);
            const departmentId = req.user?.Assistant?.department_id;
            const { student_id, enrollment_type } = req.body;

            if (!classId || isNaN(classId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            if (!student_id) {
                return res.status(400).json({
                    success: false,
                    message: 'student_id is required'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.classService.addStudentToClass(
                classId,
                student_id,
                { enrollment_type: enrollment_type || 'regular' },
                departmentId
            );

            return res.status(201).json(result);
        } catch (error) {
            console.error('Controller Error - addStudentToClass:', error);

            if (error.message.includes('not found') ||
                error.message.includes('Access denied')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            if (error.message.includes('not open') ||
                error.message.includes('is full') ||
                error.message.includes('already enrolled')) {
                return res.status(400).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    removeStudentFromClass = async (req, res) => {
        try {
            const classId = parseInt(req.params.classId);
            const studentId = parseInt(req.params.studentId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!classId || isNaN(classId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            if (!studentId || isNaN(studentId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid student ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.classService.removeStudentFromClass(
                classId,
                studentId,
                departmentId
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - removeStudentFromClass:', error);

            if (error.message.includes('not found') ||
                error.message.includes('Access denied')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    getStudentsInClass = async (req, res) => {
        try {
            const classId = parseInt(req.params.classId);
            const departmentId = req.user?.Assistant?.department_id;

            if (!classId || isNaN(classId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            if (!departmentId) {
                return res.status(403).json({
                    success: false,
                    message: 'Department information not found'
                });
            }

            const result = await this.classService.getStudentsInClass(
                classId,
                departmentId
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getStudentsInClass:', error);

            if (error.message.includes('not found') ||
                error.message.includes('Access denied')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }

    // CLASS MANAGEMENT FOR SCORE
    async getAllClassesForGrade(req, res) {
        try {
            const assistantId = req.user.user_id;

            const classes = await assistantManagementService.getClassesByAssistant(assistantId);

            return res.render("management/assistant/grade/class_list", {
                layout: "layouts/management",
                title: "Class List - Grade Management",
                role: "assistant",
                navItems: navigation.assistant,
                user: req.user,
                classes,
                message: null
            });

        } catch (error) {
            console.error("Error loading class list for grades:", error);

            return res.render("management/assistant/grade/class_list", {
                layout: "layouts/management",
                title: "Class List - Grade Management",
                role: "assistant",
                navItems: navigation.assistant,
                user: req.user,
                classes: [],
                message: "Error loading class list"
            });
        }
    }

    // UPDATE GRADE COMPONENT WEIGHTS
    async updateGradeWeights(req, res) {
        try {
            const { classId, components } = req.body;

            if (!classId) {
                return res.status(400).json({
                    success: false,
                    message: "classId is required"
                });
            }

            if (!Array.isArray(components) || components.length === 0) {
                return res.status(400).json({
                    success: false,
                    message: "No weight data provided"
                });
            }

            // ✅ CHỈ GỌI SERVICE
            await assistantManagementService
                .updateGradeWeightsAndRecalculate(classId, components);

            return res.json({
                success: true,
                message: "Weights updated & grades recalculated"
            });

        } catch (error) {
            console.error("Update grade weights error:", error);
            return res.status(500).json({
                success: false,
                message: error.message
            });
        }
    }


    // RENDER PAGE
    async renderGradeImportPage(req, res) {
        try {
            const classId = req.params.classId;
            const upload = req.query.upload || null;

            const classData = await db.Classes.findOne({
                where: { class_id: classId },
                attributes: ["class_id", "class_name"]
            });

            if (!classData) return res.status(404).send("Class not found");

            const result = await assistantManagementService.getStudentsByClassWithGrades(classId);

            const gradeComponents = await db.GradeComponents.findAll({
                where: {
                    class_id: classId,
                    is_active: 1
                },
                order: [["order_index", "ASC"]],
                attributes: ["component_id", "component_name", "weight"]
            });

            // MAP TRỌNG SỐ
            // ===== MAP TRỌNG SỐ ĐÚNG KEY CHO VIEW =====
            const gradeWeights = {
                attendance: 1,
                mini_test: 0,
                assignment: 0,
                lab_work: 0,
                midterm: 0,
                final: 0
            };

            gradeComponents.forEach(c => {
                const name = c.component_name.toLowerCase();

                if (name.includes("chuyên cần")) gradeWeights.attendance = Number(c.weight);
                if (name.includes("mini")) gradeWeights.mini_test = Number(c.weight);
                if (name.includes("assignment")) gradeWeights.assignment = Number(c.weight);
                if (name.includes("lab")) gradeWeights.lab_work = Number(c.weight);
                if (name.includes("giữa")) gradeWeights.midterm = Number(c.weight);
                if (name.includes("cuối")) gradeWeights.final = Number(c.weight);
            });

            res.render("management/assistant/grade/grades", {
                layout: "layouts/management",
                title: `Grades - ${classData.class_name}`,
                role: "assistant",
                navItems: navigation.assistant,
                user: req.user,

                classId,
                className: classData.class_name,

                gradeComponents,
                gradeWeights, 

                data: result.data,
                upload,
                errorMessage: null
            });

        } catch (err) {
            console.error("Error loading grade page:", err);
            res.status(500).send("Error loading grade page");
        }
    }



    // EXPORT GRADES TO EXCEL
    async exportGradesTemplate(req, res) {
        try {
            const classId = req.params.classId;

            const result = await assistantManagementService
                .getStudentsByClassWithGrades(classId);

            const data = result.data;
            if (!data || data.length === 0) {
                return res.status(404).send("No student data");
            }

            let className = data[0]?.class?.class_name || `class_${classId}`;
            className = className
                .replace(/[\/\\?%*:|"<>]/g, "_")
                .normalize("NFD")
                .replace(/[\u0300-\u036f]/g, "");

            const gradeComponents = await db.GradeComponents.findAll({
                where: { class_id: classId, is_active: 1 }
            });

            const weightMap = {
                mini_test: 0,
                assignment: 0,
                lab_work: 0,
                midterm: 0,
                final: 0
            };

            gradeComponents.forEach(c => {
                const name = c.component_name.toLowerCase();
                if (name.includes("mini")) weightMap.mini_test = c.weight;
                if (name.includes("assignment")) weightMap.assignment = c.weight;
                if (name.includes("lab")) weightMap.lab_work = c.weight;
                if (name.includes("giữa")) weightMap.midterm = c.weight;
                if (name.includes("cuối")) weightMap.final = c.weight;
            });

            const workbook = new ExcelJS.Workbook();
            const ws = workbook.addWorksheet("Grades");

            // ===== META =====
            ws.getCell("A1").value = `CLASS_ID=${classId}`;
            ws.addRow([]);

            // ===== HEADER =====
            const headers = [
                "STT",
                "Họ và tên",
                "Mã SV",
                "Ngày sinh",
                "Chuyên ngành",
                "Chuyên cần"
            ];

            if (weightMap.mini_test > 0) headers.push("Mini test");
            if (weightMap.assignment > 0) headers.push("Assignment");
            if (weightMap.lab_work > 0) headers.push("Lab work");
            if (weightMap.midterm > 0) headers.push("Giữa kỳ");
            if (weightMap.final > 0) headers.push("Cuối kỳ");

            headers.push("Trung bình", "Điểm chữ", "GPA", "Ghi chú");
            ws.addRow(headers);

            // ===== DATA =====
            let index = 1;
            data.forEach(s => {
                const row = [
                    index++,
                    `${s.student.user.first_name} ${s.student.user.last_name}`,
                    s.student.student_code,
                    s.student.user.date_of_birth
                        ? new Date(s.student.user.date_of_birth).toLocaleDateString("vi-VN")
                        : "",
                    s.student.major?.major_name ?? "",
                    s.attendance_rate != null
                        ? Number(s.attendance_rate) * 0.2
                        : 0
                ];

                if (weightMap.mini_test > 0) row.push(s.mini_test_grade ?? "");
                if (weightMap.assignment > 0) row.push(s.assignment_grade ?? "");
                if (weightMap.lab_work > 0) row.push(s.lab_work_grade ?? "");
                if (weightMap.midterm > 0) row.push(s.grades_summary.midterm ?? "");
                if (weightMap.final > 0) row.push(s.grades_summary.final ?? "");

                row.push(
                    s.grades_summary.total ?? "",
                    s.grades_summary.letter ?? "",
                    s.grades_summary.gpa ?? "",
                    s.notes ?? ""
                );

                ws.addRow(row);
            });

            res.setHeader(
                "Content-Type",
                "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            );
            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${className}.xlsx"`
            );

            await workbook.xlsx.write(res);
            res.end();

        } catch (err) {
            console.error(err);
            res.status(500).send("Export failed");
        }
    }


    // IMPORT GRADES FROM EXCEL
    async importGradesFromExcel(req, res) {
        try {
            const classId = req.params.classId;

            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile(req.file.path);
            const sheet = workbook.getWorksheet(1);

            // ===== CHECK CLASS ID =====
            const firstCell = sheet.getCell("A1").value;
            if (!firstCell || !String(firstCell).startsWith("CLASS_ID=")) {
                return res.redirect(`/assistant/${classId}/grades?upload=invalid_file`);
            }

            const fileClassId = String(firstCell).split("=")[1];
            if (String(fileClassId) !== String(classId)) {
                return res.redirect(`/assistant/${classId}/grades?upload=wrong_class`);
            }

            // ===== MAP HEADER -> COLUMN INDEX =====
            const headerRow = sheet.getRow(3);
            const headerMap = {};

            headerRow.eachCell((cell, col) => {
                if (cell.value) {
                    headerMap[String(cell.value).toLowerCase().trim()] = col;
                }
            });

            // ===== MAP STUDENT CODE → ID =====
            const result = await assistantManagementService
                .getStudentsByClassWithGrades(classId);

            const mapCodeToId = {};
            result.data.forEach(s => {
                mapCodeToId[String(s.student.student_code)] = s.student_id;
            });

            const cleanNumber = v => {
                if (v === null || v === undefined || v === "") return null;
                const n = Number(v);
                return isNaN(n) ? null : n;
            };

            const updates = [];

            sheet.eachRow((row, idx) => {
                if (idx <= 3) return;

                const studentCodeCol = headerMap["mã sv"];
                if (!studentCodeCol) return;

                const studentCode = String(
                    row.getCell(studentCodeCol).value || ""
                ).trim();

                const studentId = mapCodeToId[studentCode];
                if (!studentId) return;

                const update = { studentId };

                if (headerMap["mini test"])
                    update.mini_test = cleanNumber(row.getCell(headerMap["mini test"]).value);

                if (headerMap["assignment"])
                    update.assignment = cleanNumber(row.getCell(headerMap["assignment"]).value);

                if (headerMap["lab work"])
                    update.lab_work = cleanNumber(row.getCell(headerMap["lab work"]).value);

                if (headerMap["giữa kỳ"])
                    update.midterm = cleanNumber(row.getCell(headerMap["giữa kỳ"]).value);

                if (headerMap["cuối kỳ"])
                    update.final = cleanNumber(row.getCell(headerMap["cuối kỳ"]).value);

                if (headerMap["ghi chú"])
                    update.notes = row.getCell(headerMap["ghi chú"]).value
                        ? String(row.getCell(headerMap["ghi chú"]).value).trim()
                        : null;

                updates.push(update);
            });

            await assistantManagementService.updateStudentGrades(classId, updates);

            res.redirect(`/assistant/${classId}/grades?upload=success`);

        } catch (err) {
            console.error(err);
            res.status(500).send("Import failed");
        }
    }


    // BULK UPDATE GRADES (INLINE EDIT)
    async bulkUpdateGrades(req, res) {
        try {
            const { classId, updates } = req.body;

            await assistantManagementService.bulkUpdateGrades(updates);

            await assistantManagementService
                .recalculateGradesByClass(classId);

            res.json({
                success: true,
                message: "Bulk update & recalc success"
            });

        } catch (e) {
            res.status(500).json({
                success: false,
                message: e.message
            });
        }
    }

}

module.exports = new AssistantController();