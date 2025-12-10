const navigation = require('../config/navigation');
const AssistantManagementService = require('../services/assistantManagementService');
const LecturerManagementService = require('../services/lecturerManagementService');

const adminController = {
    index: (req, res) => {
        const adminId = req.params.userId;
        res.render('management/admin/index', {
            layout: 'layouts/management',
            title: 'Admin Dashboard',
            role: 'admin',
            navItems: navigation.admin,
            user: req.user || {
                name: 'Admin User',
                avatar: '/images/avatar_default.png',
                roleKey: 'admin',
                roleText: 'Administrator',
                id: adminId,
            }
        });
    },

    // ========== VIEW PAGES ==========
    getDepartment: (req, res) => {
        res.render('management/admin/department', {
            layout: 'layouts/management',
            title: 'Manage Department',
            role: 'admin',
            navItems: navigation.admin,
            user: req.user
        });
    },

    getAssistant: (req, res) => {
        res.render('management/admin/assistant', {
            layout: 'layouts/management',
            title: 'Assistant Manage',
            role: 'admin',
            navItems: navigation.admin,
            user: req.user
        });
    },

    getLecturerPage: (req, res) => {
        res.render('management/admin/lecturer', {
            layout: 'layouts/management',
            title: 'Lecturer Manage',
            role: 'admin',
            navItems: navigation.admin,
            user: req.user
        });
    },

    getChangePassword: (req, res) => {
        res.render('components/change_password', {
            layout: 'layouts/management',
            pageJS: '/js/components/change_password.js',
            PageCSS: '/css/modules/auth/change_password.css',
            title: 'Change Password',
            role: 'admin',
            navItems: navigation.admin,
            user: req.user
        });
    },

    // // ========== ADMIN MANAGEMENT ==========
    // async getAdmins(req, res) {
    //     try {
    //         const { page, limit, search } = req.query;
    //         const options = {
    //             page: parseInt(page) || 1,
    //             limit: parseInt(limit) || 20,
    //             search: search || null,
    //         };
    //         const result = await AccountManagementService.getAdmins(options);
    
    //         return res.status(200).json(result);
    //     } catch (error) {
    //         console.error('Controller Error - getAdmins:', error);
    //         return res.status(500).json({
    //             success: false,
    //             message: 'Internal server error',
    //             error: error.message
    //         });
    //     }
    // },

    // ASSISTANT MANAGEMENT
    async getAssistants(req, res) {
        try {
            const { page, limit, search, department_id, is_active } = req.query;
            const options = {
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20,
                search: search || null,
                department_id: department_id ? parseInt(department_id) : null,
                is_active: is_active !== undefined ? is_active === 'true' : null
            };
            
            const result = await AssistantManagementService.getAllAssistants(options);
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getAssistants:', error);
            return res.status(500).json({
                success: false,
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    async getAssistantById(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const result = await AssistantManagementService.getAssistantById(userId);
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - getAssistantById:', error);
            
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
    },

    async createAssistant(req, res) {
        try {
            const { userData, assistantData } = req.body;

            if (!userData || !assistantData) {
                return res.status(400).json({
                    success: false,
                    message: 'userData and assistantData are required'
                });
            }

            const result = await AssistantManagementService.createAssistant(userData, assistantData);
            return res.status(201).json(result);
        } catch (error) {
            console.error('Controller Error - createAssistant:', error);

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
    },

    async updateAssistant(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const { userData = {}, assistantData = {} } = req.body;

            if (Object.keys(userData).length === 0 && Object.keys(assistantData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No update data provided'
                });
            }

            const result = await AssistantManagementService.updateAssistant(
                userId, 
                userData, 
                assistantData
            );
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - updateAssistant:', error);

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
                message: 'Internal server error',
                error: error.message
            });
        }
    },

    async deleteAssistant(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const result = await AssistantManagementService.deleteAssistant(userId);
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - deleteAssistant:', error);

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
    },

    // LECTURER MANAGEMENT
    async getLecturers(req, res) {
        try {
            const { page, limit, search, department_id, is_active, academic_rank } = req.query;
            const options = {
                page: parseInt(page) || 1,
                limit: parseInt(limit) || 20,
                search: search || null,
                department_id: department_id ? parseInt(department_id) : null,
                is_active: is_active !== undefined ? is_active === 'true' : null,
                academic_rank: academic_rank || null
            };
            
            const result = await LecturerManagementService.getAllLecturers(options);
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

    async getLecturerById(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const result = await LecturerManagementService.getLecturerById(userId);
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
    },

    async createLecturer(req, res) {
        try {
            const { userData, lecturerData } = req.body;

            if (!userData || !lecturerData) {
                return res.status(400).json({
                    success: false,
                    message: 'userData and lecturerData are required'
                });
            }

            const result = await LecturerManagementService.createLecturer(userData, lecturerData);
            return res.status(201).json(result);
        } catch (error) {
            console.error('Controller Error - createLecturer:', error);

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
    },

    async updateLecturer(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const { userData = {}, lecturerData = {} } = req.body;

            if (Object.keys(userData).length === 0 && Object.keys(lecturerData).length === 0) {
                return res.status(400).json({
                    success: false,
                    message: 'No update data provided'
                });
            }

            const result = await LecturerManagementService.updateLecturer(
                userId, 
                userData, 
                lecturerData
            );
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - updateLecturer:', error);

            if (error.message.includes('not found')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            if (error.message.includes('required') || 
                error.message.includes('Invalid') ||
                error.message.includes('already exists') ||
                error.message.includes('Cannot delete') ||
                error.message.includes('Cannot modify')) {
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
    },

    async deleteLecturer(req, res) {
        try {
            const userId = parseInt(req.params.userId);

            if (!userId || isNaN(userId)) {
                return res.status(400).json({
                    success: false,
                    message: 'Invalid user ID'
                });
            }

            const result = await LecturerManagementService.deleteLecturer(userId);
            return res.status(200).json(result);
        } catch (error) {
            console.error('Controller Error - deleteLecturer:', error);

            if (error.message.includes('not found')) {
                return res.status(404).json({
                    success: false,
                    message: error.message
                });
            }

            if (error.message.includes('Cannot delete') || 
                error.message.includes('Cannot modify')) {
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
};

module.exports = adminController;