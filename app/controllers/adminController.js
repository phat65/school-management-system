const navigation = require('../config/navigation');
const AccountManagementService = require('../services/accountManagementService');


const adminController = {

    index: (req, res) => {
        const user = req.user;
        const adminId = req.params.userId;
        res.render('management/admin/index', {
            layout: 'layouts/management',
            title: 'Admin Dashboard - USTH',
            role: 'admin',
            navItems: navigation.admin,
            user: {
                name: 'Admin User',
                avatar: '/images/avatar_default.png',
                roleKey: 'admin',
                roleText: 'Administrator',
                id: adminId,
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
    },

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
    },

    async getUserById(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if(!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const result = await AccountManagementService.getUserById(userId);

            return res.status(200).json(result);
        } catch( error ) {
            console.error('Controller Error - getUserById:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    async updateUser(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if(!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }
            const updateData = req.body;

            if(!updateData || Object.keys(updateData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No update data provided'
                });
            }

            const result = await AccountManagementService.updateUser(userId, updateData);

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - updateUser:', error);
      
            if (error.message.includes('not found')) {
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
                message:'Internal server error',
                error: error.message
            });
        }   
    },

    async deleteUser(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if(!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const result = await AccountManagementService.deleteUserById(userId);

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - deleteUser:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    async restoreUser(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if(!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const result = await AccountManagementService.restoreUserById(userId);

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - restoreUser:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    async searchUsers(req, res) {
        try {
            const role = (req.query.role).toLowerCase();
            const search = req.query.search || null;

            const result = await AccountManagementService.searchUsers({ role, search });

            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - searchUsers:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    }
}

module.exports = adminController;