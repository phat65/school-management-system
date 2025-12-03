const navigation = require('../config/navigation');
const AccountManagementService = require('../services/accountManagementService');

const lecturerController = {
    index: (req, res) => {
        res.render('management/lecturer/index', {
            layout: 'layouts/management',
            title: 'Lecturer Dashboard - USTH',
            role: 'lecturer',
            navItems: navigation.lecturer,
            user: {
                name: 'Lecturer User',
                avatar: '/images/avatar_default.png',
                roleKey: 'lecturer',
                roleText: 'Lecturer'
            }
        });
    },
    async getLecturers(req, res) {
        try {
            const { page, limit, search } = req.query;
            const options = {
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20,
                search: search || null,
            }
            const result = await AccountManagementService.getLecturers(options);
    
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
};

module.exports = lecturerController;