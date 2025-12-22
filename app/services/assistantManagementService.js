const AssistantManagementRepository = require('../repositories/assistantManagementRepository');
const db = require("../models");
const { Assistants, Courses, Classes } = require('../models');

class AssistantManagementService {
    constructor() {
        this.repository = AssistantManagementRepository;
    }

    async getAllAssistants(options = {}) {
        try {
            const result = await this.repository.getAllAssistants(options);

            if (!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                };
            }

            result.data = result.data.map(user => this.formatAssistantData(user));
            return result;
        } catch (error) {
            throw new Error(`Service Error - getAllAssistants: ${error.message}`);
        }
    }

    async getAssistantById(userId) {
        try {
            const assistant = await this.repository.getAssistantById(userId);

            if (!assistant) {
                throw new Error('Assistant not found');
            }

            return {
                success: true,
                data: this.formatAssistantData(assistant)
            };
        } catch (error) {
            throw new Error(`Service Error - getAssistantById: ${error.message}`);
        }
    }

    async createAssistant(userData, assistantData) {
        try {
            // Validate required fields
            this.validateUserData(userData);
            this.validateAssistantData(assistantData);

            const newAssistant = await this.repository.createAssistant(userData, assistantData);

            return {
                success: true,
                message: 'Assistant created successfully',
                data: this.formatAssistantData(newAssistant)
            };
        } catch (error) {
            throw new Error(`Service Error - createAssistant: ${error.message}`);
        }
    }

    async updateAssistant(userId, userData = {}, assistantData = {}) {
        try {
            // Validate password if provided
            if (userData.password && userData.password.length < 8) {
                throw new Error('Password must be at least 8 characters long');
            }

            const updatedAssistant = await this.repository.updateAssistant(
                userId,
                userData,
                assistantData
            );

            return {
                success: true,
                message: 'Assistant updated successfully',
                data: this.formatAssistantData(updatedAssistant)
            };
        } catch (error) {
            throw new Error(`Service Error - updateAssistant: ${error.message}`);
        }
    }

    async deleteAssistant(userId) {
        try {
            await this.repository.deleteAssistant(userId);

            return {
                success: true,
                message: 'Assistant deleted successfully (soft delete)'
            };
        } catch (error) {
            throw new Error(`Service Error - deleteAssistant: ${error.message}`);
        }
    }

    async restoreAssistant(userId) {
        try {
            const restored = await this.repository.restoreAssistant(userId);
            
            return {
                success: true,
                message: 'Assistant restored successfully',
                data: this.formatAssistantData(restored)
            };
        } catch (error) {
            throw new Error(`Service Error - restoreAssistant: ${error.message}`);
        }
    }

    // Validation helpers
    validateUserData(userData) {
        if (!userData.username) throw new Error('username is required');
        if (!userData.password) throw new Error('password is required');
        if (!userData.first_name) throw new Error('first_name is required');
        if (!userData.last_name) throw new Error('last_name is required');
        if (!userData.email) throw new Error('email is required');

        // Validate email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(userData.email)) {
            throw new Error('Invalid email format');
        }

        // Validate password strength
        if (userData.password.length < 8) {
            throw new Error('Password must be at least 8 characters long');
        }
    }

    validateAssistantData(assistantData) {
        if (!assistantData.assistant_code) {
            throw new Error('assistant_code is required');
        }
        if (!assistantData.department_id) {
            throw new Error('department_id is required');
        }
    }

    // Format data
    formatAssistantData(userData) {
        const rawAssistant = userData.assistant || userData.Assistant || null;
        return {
            user_id: userData.user_id,
            username: userData.username,
            name: userData.full_name || `${userData.last_name} ${userData.first_name}`,
            first_name: userData.first_name,
            last_name: userData.last_name,
            full_name: userData.full_name,
            email: userData.email,
            date_of_birth: userData.date_of_birth,
            gender: userData.gender,
            phone: userData.phone,
            address: userData.address,
            avatar_url: userData.avatar_url,
            Assistant: rawAssistant,
            assistant: {
                assistant_code: rawAssistant?.assistant_code ?? null,
                academic_rank: rawAssistant?.academic_rank ?? null,
                degree: rawAssistant?.degree ?? null,
                office_room: rawAssistant?.office_room ?? null,
                office_hours: rawAssistant?.office_hours ?? null,
                bio: rawAssistant?.bio ?? null,
                department_id: rawAssistant?.department_id ?? null,
                department_code: rawAssistant?.department?.department_code ?? null,
                department_name: rawAssistant?.department?.department_name ?? null,
                is_active: typeof rawAssistant?.is_active === 'boolean' ? rawAssistant.is_active : (userData.is_active ?? false)
            },
            is_active: userData.is_active,
            is_deleted: !!userData.is_deleted,
            deleted_at: userData.deleted_at ? userData.deleted_at : null,
            created_at: userData.created_at,
            updated_at: userData.updated_at
        };
    }
}

module.exports = new AssistantManagementService()