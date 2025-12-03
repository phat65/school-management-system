const navigation = require('../config/navigation');
const enrollmentService = require('../services/enrollmentService');
const AccountManagementService = require('../services/accountManagementService')

class StudentController {
    index(req, res) {
        res.render('management/student/index', {
            layout: 'layouts/management',
            title: 'Student Dashboard - USTH',
            role: 'student',
            navItems: navigation.student,
            user: req.user || {
                user_id: 3,
                name: 'Student User',
                avatar: '/images/avatar_default.png',
                roleKey: 'student',
                roleText: 'Student'
            }
        });
    }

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
    }

    async getStudents(req, res) {
            try {
                const { page, limit, search } = req.query;
                const options = {
                    page: parseInt(page) || 1,
                    limit: parseInt(limit) || 20,
                    search: search || null,
                }
                const result = await AccountManagementService.getStudents(options);
        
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
}

module.exports = new StudentController();