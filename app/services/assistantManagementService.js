const AssistantManagementRepository = require('../repositories/assistantManagementRepository');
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
            assistant: {
                assistant_code: userData.Assistant?.assistant_code || null,
                position: userData.Assistant?.position || null,
                office_room: userData.Assistant?.office_room || null,
                office_hours: userData.Assistant?.office_hours || null,
                department_id: userData.Assistant?.department_id || null,
                department_code: userData.Assistant?.department?.department_code || null,
                department_name: userData.Assistant?.department?.department_name || null,
                is_active: userData.Assistant?.is_active || false
            },
            role: userData.user_role?.role?.role_name || 'assistant',
            is_active: userData.is_active,
            created_at: userData.created_at,
            updated_at: userData.updated_at
        };
    }
}

module.exports = new AssistantManagementService()