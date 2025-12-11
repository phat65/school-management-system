'use strict';

const navigation = require('../config/navigation');
const LecturerManagementService = require('../services/lecturerManagementService');
const StudentDepartmentManagementService = require('../services/studentDepartmentManagementService');
const ClassService = require('../services/classService');

class AssistantController {
    constructor() {
        this.lecturerService = LecturerManagementService;
        this.studentService = StudentDepartmentManagementService;
        this.classService = ClassService;

        
    // bind handler
    this.index = this.index.bind(this);
    this.getSchedule = this.getSchedule.bind(this);
    this.getClass = this.getClass.bind(this);
    this.getLecturerPage = this.getLecturerPage.bind(this);
    this.getStudent = this.getStudent.bind(this);
    this.getStudentCreatePage = this.getStudentCreatePage.bind(this);
    this.getStudentDetailPage = this.getStudentDetailPage.bind(this);
    this.getStudentEditPage = this.getStudentEditPage.bind(this);
    this.getGrade = this.getGrade.bind(this);
    this.getChangePassword = this.getChangePassword.bind(this);

    this.getLecturers = this.getLecturers.bind(this);
    this.getLecturerById = this.getLecturerById.bind(this);

    this.getStudents = this.getStudents.bind(this);
    this.getStudentById = this.getStudentById.bind(this);
    this.createStudent = this.createStudent.bind(this);
    this.updateStudent = this.updateStudent.bind(this);
    this.deleteStudent = this.deleteStudent.bind(this);

    this.getClasses = this.getClasses.bind(this);
    this.getClassById = this.getClassById.bind(this);
    this.createClass = this.createClass.bind(this);
    this.updateClass = this.updateClass.bind(this);
    this.deleteClass = this.deleteClass.bind(this);

    this.addStudentToClass = this.addStudentToClass.bind(this);
    this.removeStudentFromClass = this.removeStudentFromClass.bind(this);
    this.getStudentsInClass = this.getStudentsInClass.bind(this);
    }

    index(req, res) {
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


    getSchedule(req, res) {
        res.render('management/assistant/timetable', {
            layout: 'layouts/management',
            title: 'Schedule Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getClass(req, res) {
        res.render('management/assistant/class', {
            layout: 'layouts/management',
            title: 'Class Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getLecturerPage(req, res) {
        res.render('management/assistant/lecturer', {
            layout: 'layouts/management',
            title: 'Lecturer Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getStudent(req, res) {
        res.render('management/assistant/student', {
            layout: 'layouts/management',
            title: 'Student Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            PageCSS: '/css/modules/management/assistant/studentmanage.css',
            PageJS: '/js/modules/assistant/studentmanage.js',
            user: req.user
        });
    }

    getStudentCreatePage(req, res) {
    res.render('management/assistant/student_create', {
        layout: 'layouts/management',
        title: 'Create Student',
        role: 'assistant',
        navItems: navigation.assistant,
        PageCSS: '/css/modules/management/assistant/studentCreate.css',
        PageJS: '/js/modules/assistant/studentCreate.js',
        user: req.user
        });
}

  // ====== STUDENT - DETAIL VIEW ======
getStudentDetailPage(req, res) {
    res.render('management/assistant/student_detail', {
        layout: 'layouts/management',
        title: 'Student Detail',
        role: 'assistant',
        navItems: navigation.assistant,
        PageJS: '/js/modules/assistant/studentDetail.js',
        PageCSS: '/css/modules/management/assistant/studentDetail.css',
        user: req.user
        });
  }

  // ====== STUDENT - EDIT VIEW ======
  getStudentEditPage(req, res) {
    res.render('management/assistant/student_edit', {
        layout: 'layouts/management',
        title: 'Edit Student',
        role: 'assistant',
        navItems: navigation.assistant,
        PageCSS: '/css/modules/management/assistant/studentEdit.css',
        PageJS: '/js/modules/assistant/studentEdit.js',
        user: req.user
        });
  }
  

    getGrade(req, res) {
        res.render('management/assistant/grade', {
            layout: 'layouts/management',
            title: 'Grade Manage',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    getChangePassword(req, res) {
        res.render('components/change_password', {
            layout: 'layouts/management',
            title: 'Change Password',
            PageJS: '/js/components/change_password.js',
            PageCSS: '/css/modules/auth/change_password.css',
            role: 'assistant',
            navItems: navigation.assistant,
            user: req.user
        });
    }

    async getLecturers(req, res) {
        try {
            // departmentId đã được middleware set (giữ nguyên logic cũ)
            const departmentId = req.departmentId;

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

    async getLecturerById(req, res) {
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

    async getStudents(req, res) {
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

    async getStudentById(req, res) {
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

    async createStudent(req, res) {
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

    async updateStudent(req, res) {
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

    async deleteStudent(req, res) {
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

    async getClasses(req, res) {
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

    async getClassById(req, res) {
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

    async createClass(req, res) {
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

    async updateClass(req, res) {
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

    async deleteClass(req, res) {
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

    async addStudentToClass(req, res) {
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

    async removeStudentFromClass(req, res) {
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

    async getStudentsInClass(req, res) {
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
}

module.exports = new AssistantController();