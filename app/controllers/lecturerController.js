const navigation = require('../config/navigation');
const ClassService = require('../services/classService');

const lecturerController = {
    index: (req, res) => {
        const lectureId = req.params.userId
        res.render('management/lecturer/index', {
            layout: 'layouts/management',
            title: 'Lecturer Dashboard',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user || {
                name: 'Lecturer User',
                avatar: '/images/avatar_default.png',
                roleKey: 'lecturer',
                roleText: 'Lecturer',
                id: lectureId,
            }
        });
    },

    getClass: (req, res) => {
        res.render('management/lecturer/class', {
            layout: 'layouts/management',
            title: 'Class Manage',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user
        });
    },

    getAttendance: (req, res) => {
        res.render('management/lecturer/attendance', {
            layout: 'layouts/management',
            title: 'Attendance Manage',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user
        });
    },

    getSchedule: (req, res) => {
        res.render('management/lecturer/schedule', {
            layout: 'layouts/management',
            title: 'Schedule Manage',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user
        });
    },

    getChangePassword: (req, res) => {
        res.render('components/change_password', {
            layout: 'layouts/management',
            pageCSS: '/css/modules/auth/change_password.css',
            pageJS: '/js/components/change_password.js',
            title: 'Change Password',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: req.user
        });
    },

    async getLecturerClasses(req, res) {
        try {
            const lecturerId = req.user?.user_id;
            const userRole = req.user?.role;

            if (!lecturerId || userRole !== 'lecturer') {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied. Lecturer only'
                });
            }

            const { semester_id, class_status } = req.query;

            const options = {
                semester_id: semester_id ? parseInt(semester_id) : null,
                class_status: class_status || null
            };

            const result = await ClassService.getClassesByLecturer(
                lecturerId,
                options
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getLecturerClasses:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    async getLecturerClassStudents(req, res) {
        try {
            const classId = parseInt(req.params.classId);
            const lecturerId = req.user?.user_id;
            const userRole = req.user?.role;

            if (!classId || isNaN(classId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid class ID'
                });
            }

            if (!lecturerId || userRole !== 'lecturer') {
                return res.status(403).json({
                    success: false,
                    message: 'Access denied. Lecturer only'
                });
            }

            const result = await ClassService.getStudentsInClass(
                classId,
                null,
                lecturerId
            );

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getLecturerClassStudents:', error);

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
    },
};

module.exports = lecturerController;