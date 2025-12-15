const navigation = require('../config/navigation');
const LecturerManagementService = require('../services/lecturerManagementService');
const StudentDepartmentManagementService = require('../services/studentDepartmentManagementService');
const db = require("../models"); 
const ExcelJS = require('exceljs');
const assistantManagementService = require("../services/assistantManagementService");

class AssistantController {
    constructor() {
        this.lecturerService = LecturerManagementService;
        this.studentService = StudentDepartmentManagementService;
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

    getStudentDetailPage = (req, res) => {
        res.render('management/assistant/student_detail', {
            layout: 'layouts/management',
            title: 'Student Detail',
            role: 'assistant',
            navItems: navigation.assistant,
            pageJS: '/js/modules/assistant/studentDetail.js',
            pageCSS: '/css/modules/management/assistant/studentDetail.css',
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


    // CLASS MANAGEMENT FOR SCORE
    async getAllClassesForGrade(req, res) {
        try {
            const result = await assistantManagementService.getAllClasses();

            const classes = result?.data || []; 

            res.render("management/assistant/grade/class_list", {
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

            res.render("management/assistant/grade/class_list", {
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

    // RENDER PAGE
    async renderGradeImportPage(req, res) {
        try {
            const classId = req.params.classId;

            const classData = await db.Classes.findOne({
                where: { class_id: classId },
                attributes: ["class_id", "class_name"]
            });

            if (!classData) return res.status(404).send("Class not found");

            const result = await assistantManagementService.getStudentsByClassWithGrades(classId);
            const data = result.data;

            res.render('management/assistant/grade/grades', {
                layout: 'layouts/management',
                title: `Grades - ${classData.class_name}`,
                role: 'assistant',
                navItems: navigation.assistant,
                user: req.user,
                classId,
                className: classData.class_name,
                data,
                classInfo: data[0]?.class || {}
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

            const result = await assistantManagementService.getStudentsByClassWithGrades(classId);
            const data = result.data;

            if (!data || data.length === 0) {
            return res.status(404).send("No student data found");
            }

            let className = data[0]?.class?.class_name || "class";
            className = className.replace(/[\r\n\t]/g, "");
            className = className.replace(/[\/\\?%*:|"<>]/g, "_");
            const encodedFileName = encodeURIComponent(className) + ".xlsx";

            const asciiFallback = className.replace(/[^\x00-\x7F]/g, "_") + ".xlsx";

            const wb = new ExcelJS.Workbook();
            const ws = wb.addWorksheet("Grade Template");

            ws.addRow([
            "STT", "Họ và tên", "Mã sinh viên", "Ngày sinh", "Chuyên ngành",
            "Điểm chuyên cần", "Điểm giữa kỳ", "Điểm cuối kỳ",
            "Điểm trung bình", "Điểm chữ", "GPA", "Ghi chú"
            ]);

            let index = 1;
            data.forEach(s => {
            ws.addRow([
                index++,
                `${s.student.user.first_name} ${s.student.user.last_name}`,
                s.student.student_code,
                s.student.user.date_of_birth || "",
                s.student.major?.major_name || "",
                s.attendance_score ?? "",
                s.grades_summary?.midterm ?? "",
                s.grades_summary?.final ?? "",
                s.grades_summary?.total ?? "",
                s.grades_summary?.letter ?? "",
                s.grades_summary?.gpa ?? "",
                s.notes ?? ""
            ]);
            });

            res.setHeader("Cache-Control", "no-store");
            res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

            res.setHeader(
            "Content-Disposition",
            `attachment; filename="${asciiFallback}"; filename*=UTF-8''${encodedFileName}`
            );

            await wb.xlsx.write(res);
            res.end();

        } catch (err) {
            console.error(err);
            res.status(500).send("Export failed: " + err.message);
        }
    }

    // IMPORT GRADES FROM EXCEL
    async importGradesFromExcel(req, res) {
        try {
            const classId = req.params.classId;

            const workbook = new ExcelJS.Workbook();
            await workbook.xlsx.readFile(req.file.path);
            const sheet = workbook.getWorksheet(1);

            const result = await assistantManagementService.getStudentsByClassWithGrades(classId);
            const data = result.data;

            const mapCodeToId = {};
            data.forEach(s => {
            mapCodeToId[s.student.student_code] = s.student_id;
            });

            const cleanValue = (val, type = "number") => {
            if (
                val === null ||
                val === undefined ||
                val === "" ||
                val === "N/A" ||
                val === "NA" ||
                val === "-" 
            ) return null;

            if (type === "number") {
                const num = parseFloat(val);
                return isNaN(num) ? null : num;
            }

            if (type === "string") {
                return String(val).trim().slice(0, 5); 
            }

            return null;
            };

            const updates = [];

            sheet.eachRow((row, rowIndex) => {
            if (rowIndex === 1) return; 

            const studentCode = row.getCell(3).value;
            const studentId = mapCodeToId[studentCode];

            if (!studentId) return; 

            updates.push({
                studentId,
                attendance: cleanValue(row.getCell(6).value, "number"),
                midterm:    cleanValue(row.getCell(7).value, "number"),
                final:      cleanValue(row.getCell(8).value, "number"),
                average:    cleanValue(row.getCell(9).value, "number"),
                letter:     cleanValue(row.getCell(10).value, "string"),
                gpa:        cleanValue(row.getCell(11).value, "number"),
                comment:    cleanValue(row.getCell(12).value, "string")
            });
            });

            await assistantManagementService.updateStudentGrades(classId, updates);

            return res.redirect(`/assistant/${classId}/grades`);

        } catch (err) {
            return res.status(500).send("Import failed: " + err.message);
        }
    }

    // UPDATE A SINGLE GRADE
    async updateSingleGrade(req, res) {
        try {
            const { classId, enrollmentId } = req.params;

            let {
            midterm,
            final,
            total,
            letter,
            gpa,
            notes
            } = req.body;

            if (!letter || letter.trim() === "" || letter === "N/A") {
            letter = null;
            } else if (letter.length > 2) {
            letter = letter.substring(0, 2);
            }

            const cleanNumber = (v) =>
            !v || v === "" || v === "N/A" ? null : Number(v);

            midterm = cleanNumber(midterm);
            final = cleanNumber(final);
            total = cleanNumber(total);
            gpa = cleanNumber(gpa);
            const payload = {
            enrollment_id: enrollmentId,
            midterm,
            final,
            total,
            letter,
            gpa,
            notes: notes || null
            };
            await assistantManagementService.updateSingleGrade(payload);

            res.redirect(`/assistant/${classId}/grades`);

        } catch (err) {
            console.error("Update failed:", err);
            res.status(500).send("Update failed: " + err.message);
        }
    }
}

module.exports = new AssistantController();