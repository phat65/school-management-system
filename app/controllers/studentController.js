const navigation = require('../config/navigation');
const enrollmentService = require('../services/enrollmentService');


class StudentController {
    index(req, res) {
        const user = req.user.sub;
        const studentId = req.params.userId; 
        res.render('management/student/index', {
            layout: 'layouts/management',
            title: 'Student Dashboard - USTH',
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

    
}

module.exports = new StudentController();