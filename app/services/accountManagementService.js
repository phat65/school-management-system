const AccountManagementRepository = require('../repositories/accountManagementRepository');

class AccountManagementService {
    constructor(){
        this.repository = AccountManagementRepository;
    }

    async getAdmins(options = {}) {
        try {
            const result = await this.repository.getUsersWithRoleAdmin(options);

            if(!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                }
            }

            result.data = result.data.map(user => this.formatAdminData(user));
            return result
        } catch( error ) {
            throw new Error(`Service Error - getAdmins: ${error.message}`);
        } 
    }
    formatAdminData(userInstance) {
        const userData = userInstance.toJSON();

        return {
            user_id: userData.user_id,
            name: userData.full_name || `${userData.first_name} ${userData.last_name}`,
            first_name: userData.first_name,
            last_name: userData.last_name,
            email: userData.email,
            date_of_birth: userData.date_of_birth,
            gender: userData.gender,
            phone: userData.phone,
            address: userData.address,

            admin: {
                admin_code: userData.Admin.admin_code
            },

            role: userData.user_role.role.role_name,
            is_active: userData.is_active,
            created_at: userData.created_at
        };
    }

    async getLecturers(options = {}) {
        try {
            const result = await this.repository.getUsersWithRoleLecturer(options);

            if(!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                }
            }

            result.data = result.data.map(user => this.formatLecturerData(user));
            return result
        } catch( error ) {
            throw new Error(`Service Error - getLecturers: ${error.message}`);
        } 
    }
    formatLecturerData(userInstance) {
        const userData = userInstance.toJSON();

        return {
            user_id: userData.user_id,
            name: userData.full_name || `${userData.first_name} ${userData.last_name}`,
            first_name: userData.first_name,
            last_name: userData.last_name,
            email: userData.email,
            date_of_birth: userData.date_of_birth,
            gender: userData.gender,
            phone: userData.phone,
            address: userData.address,

            lecturer: {
                lecturer_code: userData.Lecturer.lecturer_code,
                academic_rank: userData.Lecturer.academic_rank,
                degree: userData.Lecturer.degree,
                office_room: userData.Lecturer.office_room,
                office_hours: userData.Lecturer.office_hours,
                department_name: userData.Lecturer.department.department_name
            },

            role: userData.user_role.role.role_name,
            is_active: userData.is_active,
            created_at: userData.created_at
        };
    }

    async getStudents(options = {}) {
        try {
            const result = await this.repository.getUsersWithRoleStudent(options);

            if(!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                }
            }

            result.data = result.data.map(user => this.formatStudentData(user));
            return result
        } catch( error ) {
            throw new Error(`Service Error - getStudents: ${error.message}`);
        } 
    }
    formatStudentData(userInstance) {
        const userData = userInstance.toJSON();

        return {
            user_id: userData.user_id,
            name: userData.full_name || `${userData.first_name} ${userData.last_name}`,
            first_name: userData.first_name,
            last_name: userData.last_name,
            email: userData.email,
            date_of_birth: userData.date_of_birth,
            gender: userData.gender,
            phone: userData.phone,
            address: userData.address,

            student: {
                student_code: userData.Student.student_code,
                admission_year: userData.Student.admission_year,
                expected_graduation_year: userData.Student.expected_graduation_year,
                majors: [
                    {
                        major_code: userData.Student.major.major_code,
                        major_name: userData.Student.major.major_name,
                        degree_type: userData.Student.major.degree_type
                    }
                ]
            },

            role: userData.user_role.role.role_name,
            is_active: userData.is_active,
            created_at: userData.created_at
        };
    }
}
module.exports = new AccountManagementService;