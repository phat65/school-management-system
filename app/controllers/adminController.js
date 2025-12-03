const navigation = require('../config/navigation');
const AccountManagementService = require('../services/accountManagementService');


const adminController = {
    index: (req, res) => {
        res.render('management/admin/index', {
            layout: 'layouts/management',
            title: 'Admin Dashboard - USTH',
            role: 'admin',
            navItems: navigation.admin,
            user: {
                name: 'Admin User',
                avatar: '/images/avatar_default.png',
                roleKey: 'admin',
                roleText: 'Administrator'
            }
        });
    },

    account: (req, res) => {
        res.render('management/admin/account', {
            layout: 'layouts/management',
            title: 'Account Management - USTH',
            role: 'admin',
            navItems: navigation.admin,
            user: {
                name: 'Admin User',
                avatar: '/images/avatar_default.png',
                roleKey: 'admin',
                roleText: 'Administrator'
            }
        });
    },

    async getAdmins(req, res) {
        try {
            const { page, limit, search } = req.query;
            const options = {
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20,
                 search: search || null,
            }
            const result = await AccountManagementService.getAdmins(options);
    
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getAdmins:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
};

module.exports = adminController;