const navigation = require('../config/navigation');
const enrollmentService = require('../services/enrollmentService');
const ClassService = require('../services/classService');

const studentController = {
    index:(req, res) => {
        const studentId = req.params.userId; 
        res.render('management/student/index', {
            layout: 'layouts/management',
            title: 'Student Dashboard',
            role: 'student',
            navItems: navigation.student,
            user: req.user || {
                name: 'Student User',
                avatar: '/images/avatar_default.png',
                roleKey: 'student',
                roleText: 'Student',
                id: studentId, 
            }
        });
    },

    getTimetable: (req, res) => {
        res.render('management/student/timetable', {
            layout: 'layouts/management',
            title: 'Timetable',
            role: 'student',
            navItems: navigation.student,
            user: req.user || {
                user_id: 73,
                name: 'Student User',
                avatar: '/images/avatar_default.png',
                roleKey: 'student',
                roleText: 'Student'
            }
        });
    },

    getResults: (req, res) => {
        res.render('management/student/results', {
            layout: 'layouts/management',
            title: 'Result',
            role: 'student',
            navItems: navigation.student,
            user: req.user || {
                user_id: req.params.userId,
                name: 'Student User',
                avatar: '/images/avatar_default.png',
                roleKey: 'student',
                roleText: 'Student'
            }
        });
    },

    getChangePassword: (req, res) => {
        res.render('components/change_password', {
            layout: 'layouts/management',
            title: 'Change Password',
            pageCSS: '/css/modules/auth/change_password.css',
            pageJS: '/js/components/change_password.js',
            role: 'student',
            navItems: navigation.student,
            user: req.user
        });
    },

    // API METHODS
    async getEnrollmentsByStudent(req, res) {
        try {
            const studentId = parseInt(req.params.studentId);
            
            const semesterId = req.query.semesterId 
                ? parseInt(req.query.semesterId) 
                : null;

            if (!studentId || isNaN(studentId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid student ID'
                });
            }

            const result = await enrollmentService.getEnrollmentsByStudent(
                studentId, 
                semesterId
            );

            return res.status(200).json(result);

        } catch (error) {
            console.error('Error in getEnrollmentsByStudent:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },
    async getStudentClasses(req, res) {
        try {
            const studentId = req.user?.user_id;
            const userRole = req.user?.role;

            if (!studentId || userRole !== 'student') {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied. Student only'
                });
            }

            const { semester_id, enrollment_status } = req.query;

            const options = {
                semester_id: semester_id ? parseInt(semester_id) : null,
                enrollment_status: enrollment_status || 'enrolled'
            };

            const result = await ClassService.getClassesByStudent(
                studentId,
                options
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getStudentClasses:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
};

module.exports = studentController;