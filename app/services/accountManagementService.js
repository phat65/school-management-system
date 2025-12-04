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


    async updateUser(userId, updateData) {
        try {
            const currentUser = await this.repository.getUserById(userId);

            if(!currentUser) {
                throw new Error('User not found');
            }

            const currentRole = currentUser.user_role?.role?.role_name;

            if(updateData.email && updateData.email !== currentUser.email) {
                await this.validateEmail(updateData.email, userId);
            }

            const isRoleChanged = updateData.role && updateData.role !== currentRole;

            if( isRoleChanged ) {
                return await this.updateUserWithRoleChange(
                    userId,
                    currentRole,
                    updateData
                );
            } else {
                return await this.updateUserSameRole(
                    userId,
                    currentRole,
                    updateData
                );
            }
        } catch (error) {
            throw new Error(`Service Error - updateUser: ${error.message}`);
        }
    }

    async updateUserSameRole(userId, currentRole, updateData) {
        try {
            const commonFields = {
                first_name: updateData.first_name,
                last_name: updateData.last_name,
                email: updateData.email,
                date_of_birth: updateData.date_of_birth,
                gender: updateData.gender,
                phone: updateData.phone,
                address: updateData.address,
                avatar_url: updateData.avatar_url,
                is_active: updateData.is_active,
                password_hash: updateData.password
            };

            Object.keys(commonFields).forEach(key => {
                if (commonFields[key] === undefined) {
                    delete commonFields[key];
                }
            });

            if (Object.keys(commonFields).length > 0) {
                await this.repository.updateUserCommonInfo(userId, commonFields);
            }

            if (currentRole === 'admin') {
                if (updateData.admin_code !== undefined) {
                    await this.repository.updateAdminSpecificInfo(userId, {
                        admin_code: updateData.admin_code
                    });
                }
            } else if (currentRole === 'lecturer') {
                const lecturerFields = {
                    lecturer_code: updateData.lecturer_code,
                    department_id: updateData.department_id,
                    academic_rank: updateData.academic_rank,
                    degree: updateData.degree,
                    specialization: updateData.specialization,
                    office_room: updateData.office_room,
                    office_hours: updateData.office_hours
                };
                
                Object.keys(lecturerFields).forEach(key => {
                    if (lecturerFields[key] === undefined) {
                        delete lecturerFields[key];
                    }
                });

                if (Object.keys(lecturerFields).length > 0) {
                    await this.repository.updateLecturerSpecificInfo(userId, lecturerFields);
                }
            } else if (currentRole === 'student') {
                const studentFields = {
                    student_code: updateData.student_code,
                    major_id: updateData.major_id,
                    admission_year: updateData.admission_year,
                    expected_graduation_year: updateData.expected_graduation_year,
                    student_status: updateData.student_status,
                    academic_advisor_id: updateData.academic_advisor_id
                };

                Object.keys(studentFields).forEach(key => {
                    if (studentFields[key] === undefined) {
                        delete studentFields[key];
                    }
                });

                if (Object.keys(studentFields).length > 0) {
                    await this.repository.updateStudentSpecificInfo(userId, studentFields);
                }
            }

            const updatedUser = await this.repository.getUserById(userId);

            return {
                success: true,
                message: 'User updated successfully',
                data: this.formatUserData(updatedUser)
            }
        } catch (error) {
            throw new Error(`Service Error - updateUserSameRole: ${error.message}`);
        }
    }

    async updateUserWithRoleChange(userId, currentRole, updateData) {
        try {
            const newRole = updateData.role;

            const validRoles = ['admin', 'lecturer', 'student'];
            if(!validRoles.includes(newRole)) {
                throw new Error(`Invalid role: ${newRole}`);
            }

            this.validateRoleSpecificFields(newRole, updateData);

            const commonFields = {
                first_name: updateData.first_name,
                last_name: updateData.last_name,
                email: updateData.email,
                date_of_birth: updateData.date_of_birth,
                gender: updateData.gender,
                phone: updateData.phone,
                address: updateData.address,
                avatar_url: updateData.avatar_url,
                is_active: updateData.is_active,
                password_hash: updateData.password
            }

            Object.keys(commonFields).forEach(key => {
                if (commonFields[key] === undefined) {
                delete commonFields[key];
                }
            });

            if (Object.keys(commonFields).length > 0) {
                await this.repository.updateUserCommonInfo(userId, commonFields);
            }

            const newRoleData = this.extractRoleSpecificData(newRole, updateData);

            const updatedUser = await this.repository.changeUserRole(
                userId,
                currentRole,
                newRole,
                newRoleData
            );

            return {
                success: true,
                message: `User role changed from ${currentRole} to ${newRole} successfully`,
                data: this.formatUserData(updatedUser)
            };
        } catch (error) {
            throw new Error(`Service Error - updateUserWithRoleChange: ${error.message}`);
        }
    }

    validateRoleSpecificFields(role, data) {
        if(role === 'lecturer') {
            if(!data.department_id) {
                throw new Error('department_id is required for lecturer role');
            }
        }

        if(role === 'student') {
            if (!data.major_id) {
                throw new Error('major_id is required for student role');
            }
            if (!data.admission_year) {
                throw new Error('admission_year is required for student role');
            }
        }
    }

    extractRoleSpecificData(role, data) {
        if (role === 'admin') {
            return {
                admin_code: data.admin_code
            };
        }
        
        if (role === 'lecturer') {
            return {
                lecturer_code: data.lecturer_code,
                department_id: data.department_id,
                academic_rank: data.academic_rank,
                degree: data.degree,
                specialization: data.specialization,
                office_room: data.office_room,
                office_hours: data.office_hours
            };
        }

        if (role === 'student') {
            return {
                student_code: data.student_code,
                major_id: data.major_id,
                admission_year: data.admission_year,
                expected_graduation_year: data.expected_graduation_year,
                student_status: data.student_status,
                academic_advisor_id: data.academic_advisor_id
            };
        }

        return {};
    }

    async validateEmail(email, excludeUserId = null) {
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if(!emailRegex.test(email)) {
            throw new Error('Invalid email format');
        }

        const emailExists = await this.repository.isEmailExists(email, excludeUserId);

        if(emailExists) {
            throw new Error('Email already exists');
        }
    }

    formatUserData(userData) {
        const role = userData.user_role?.role?.role_name;

        const baseData = {
            user_id: userData.user_id,
            username: userData.username,
            email: userData.email,
            first_name: userData.first_name,
            last_name: userData.last_name,
            full_name: userData.full_name,
            date_of_birth: userData.date_of_birth,
            gender: userData.gender,
            phone: userData.phone,
            address: userData.address,
            avatar_url: userData.avatar_url,
            is_active: userData.is_active,
            role: role,
            created_at: userData.created_at,
            updated_at: userData.updated_at
        }

        if(role === 'admin' && userData.admin) {
            baseData.admin = {
                admin_code: userData.admin.admin_code
            };
        }

        if (role === 'lecturer' && userData.lecturer) {
            baseData.lecturer = {
                lecturer_code: userData.lecturer.lecturer_code,
                department_id: userData.lecturer.department_id,
                academic_rank: userData.lecturer.academic_rank,
                degree: userData.lecturer.degree,
                specialization: userData.lecturer.specialization,
                office_room: userData.lecturer.office_room,
                office_hours: userData.lecturer.office_hours,
                department: userData.lecturer.department
            };
        }   

        if (role === 'student' && userData.student) {
            baseData.student = {
                student_code: userData.student.student_code,
                major_id: userData.student.major_id,
                admission_year: userData.student.admission_year,
                expected_graduation_year: userData.student.expected_graduation_year,
                student_status: userData.student.student_status,
                gpa: userData.student.gpa,
                total_credits: userData.student.total_credits,
                major: userData.student.major,
                academic_advisor_id: userData.student.academic_advisor_id
            };
        }

        return baseData;
    }

    async getUserById(userId) {
        try {
            const user = await this.repository.getUserById(userId);

            if (!user) {
                throw new Error('User not found');
            }

            return {
                success: true,
                data: this.formatUserData(user)
            };
        } catch (error) {
            throw new Error(`Service Error - getUserById: ${error.message}`);
        }
    }

    async deleteUserById(userId) {
        try {
            const user = await this.repository.getUserById(userId);

            if (!user) {
                throw new Error('User not found');
            }

            const result = await this.repository.deleteUser(userId);
            return result;
        } catch (error) {
            throw new Error(`Service Error - deleteUserById: ${error.message}`);
        }
    }

    async restoreUserById(userId) {
        try {
            const user = await this.repository.getUserById(parseInt(userId));

            if (!user) {
                throw new Error('User not found');
            }

            const result = await this.repository.restoreUser(parseInt(userId));
            return result;
        } catch (error) {
             throw new Error(`Service Error - restoreUser: ${error.message}`);
        }
    }

    async searchUsers(options = {}) {
        try {
            const role = (options.role || 'all').toLowerCase();
            const search = options.search || null;
            const page = parseInt(options.page, 10) || 1;
            const limit = parseInt(options.limit, 10) || 10;

            const mapAdmin = u => ({
                user_id: u.user_id,
                full_name: u.full_name || `${u.first_name} ${u.last_name}`,
                email: u.email,
                role: 'admin',
                code: u.Admin?.admin_code || null,
                created_at: u.created_at
            });

            const mapLecturer = u => ({
                user_id: u.user_id,
                full_name: u.full_name || `${u.first_name} ${u.last_name}`,
                email: u.email,
                role: 'lecturer',
                code: u.Lecturer?.lecturer_code || null,
                created_at: u.created_at
            });

            const mapStudent = u => ({
                user_id: u.user_id,
                full_name: u.full_name || `${u.first_name} ${u.last_name}`,
                email: u.email,
                role: 'student',
                code: u.Student?.student_code || null,
                created_at: u.created_at
            });

            if (role === 'admin') {
                const res = await this.repository.getUsersWithRoleAdmin({ page, limit, search });
                const rows = (res.data || res.rows || []).map(mapAdmin);
                return {
                    success: true,
                    total: res.total || 0,
                    total_pages: Math.ceil((res.total || 0) / limit),
                    current_page: page,
                    data: rows
                };
            }

            if (role === 'lecturer') {
                const res = await this.repository.getUsersWithRoleLecturer({ page, limit, search });
                const rows = (res.data || res.rows || []).map(mapLecturer);
                return {
                    success: true,
                    total: res.total || 0,
                    total_pages: Math.ceil((res.total || 0) / limit),
                    current_page: page,
                    data: rows
                };
            }

            if (role === 'student') {
                const res = await this.repository.getUsersWithRoleStudent({ page, limit, search });
                const rows = (res.data || res.rows || []).map(mapStudent);
                return {
                    success: true,
                    total: res.total || 0,
                    total_pages: Math.ceil((res.total || 0) / limit),
                    current_page: page,
                    data: rows
                };
            }
        } catch (error) {
            throw new Error(`Service Error - searchUsers: ${error.message}`);
        }
    }
}
module.exports = new AccountManagementService;