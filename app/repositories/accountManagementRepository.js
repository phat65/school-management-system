const {Op} = require('sequelize');
const { Users, Admins, Lecturers, Students, Departments, Majors, Roles, UserRoles } = require('../models');
class accountManagementRepository {
    async getUsersWithRoleAdmin(options = {}) {
        try{
            const { page = 1, limit= 20, search = null} = options;
            const offset = (page - 1) * limit;

            const whereConditions = {
                is_deleted : false
            };

            if(search) {
                whereConditions[Op.or] = [
                    { first_name: {[Op.like] : '%${search}%'}},
                    { last_name: {[Op.like] : '%${search}%'}},
                    { email: {[Op.like] : '%${search}%'}},
                    { admin_code: {[Op.like] : '%${search}%'}},
                ];
            }

            const { count, rows} = await Users.findAndCountAll({
                where: whereConditions,
                include: [
                    {
                        model: Admins,
                        as: 'Admin',
                        required: true,
                        attributes: ['admin_code']
                    },
                    {
                        model: UserRoles,
                        as: 'user_role',
                        required: true,
                        include: [
                            {
                                model: Roles,
                                as: 'role',
                                where: { role_name: 'admin' },
                                attributes: ['role_name']
                            }
                        ]
                    }
                ],
                attributes: [
                    'user_id',
                    'first_name',
                    'last_name',
                    'full_name',
                    'email',
                    'date_of_birth',
                    'gender',
                    'phone',
                    'address',
                    'is_active',
                    'created_at'
                ],
                limit,
                offset,
                order: [['created_at', 'DESC']],
                distinct: true
            });
            return {
                total: count,
                total_pages: Math.ceil(count/limit),
                current_page: page,
                data: rows
            };
        } catch(error) {
            throw new Error(`Repository Error - getUserWithRoleAdmin: ${error.message}`);
        }
    }

    async getUsersWithRoleLecturer(options = {}) {
        try{
            const { page = 1, limit= 20, search = null} = options;
            const offset = (page - 1) * limit;

            const whereConditions = {
                is_deleted : false
            };

            if(search) {
                whereConditions[Op.or] = [
                    { first_name: {[Op.like] : '%${search}%'}},
                    { last_name: {[Op.like] : '%${search}%'}},
                    { email: {[Op.like] : '%${search}%'}},
                    { lecturer_code: {[Op.like] : '%${search}%'}},
                ];
            }

            const { count, rows} = await Users.findAndCountAll({
                where: whereConditions,
                include: [
                    {
                        model: Lecturers,
                        as: 'Lecturer',
                        required: true,
                        attributes: ['lecturer_code', 'academic_rank', 'degree', 'office_room', 'office_hours'],
                        include: [
                            {
                                model: Departments,
                                as: 'department',
                                attributes: ['department_name']
                            }
                        ]
                    },
                    {
                        model: UserRoles,
                        as: 'user_role',
                        required: true,
                        include: [
                            {
                                model: Roles,
                                as: 'role',
                                where: { role_name: 'lecturer' },
                                attributes: ['role_name']
                            }
                        ]
                    }
                ],
                attributes: [
                    'user_id',
                    'first_name',
                    'last_name',
                    'full_name',
                    'email',
                    'date_of_birth',
                    'gender',
                    'phone',
                    'address',
                    'is_active',
                    'created_at'
                ],
                limit,
                offset,
                order: [['created_at', 'DESC']],
                distinct: true
            });
            return {
                total: count,
                total_pages: Math.ceil(count/limit),
                current_page: page,
                data: rows
            };
        } catch(error) {
            throw new Error(`Repository Error - getUserWithRoleLecturer: ${error.message}`);
        }
    }

    async getUsersWithRoleStudent(options = {}) {
        try{
            const { page = 1, limit= 20, search = null} = options;
            const offset = (page - 1) * limit;

            const whereConditions = {
                is_deleted : false
            };

            if(search) {
                whereConditions[Op.or] = [
                    { first_name: {[Op.like] : '%${search}%'}},
                    { last_name: {[Op.like] : '%${search}%'}},
                    { email: {[Op.like] : '%${search}%'}},
                    { student_code: {[Op.like] : '%${search}%'}},
                ];
            }

            const { count, rows} = await Users.findAndCountAll({
                where: whereConditions,
                include: [
                    {
                        model: Students,
                        as: 'Student',
                        required: true,
                        attributes: ['student_code', 'admission_year', 'expected_graduation_year'],
                        include: [
                            {
                                model: Majors,
                                as: 'major',
                                attributes: [ 'major_code', 'major_name', 'degree_type']
                            }
                        ]
                    },
                    {
                        model: UserRoles,
                        as: 'user_role',
                        required: true,
                        include: [
                            {
                                model: Roles,
                                as: 'role',
                                where: { role_name: 'student' },
                                attributes: ['role_name']
                            }
                        ]
                    }
                ],
                attributes: [
                    'user_id',
                    'first_name',
                    'last_name',
                    'full_name',
                    'email',
                    'date_of_birth',
                    'gender',
                    'phone',
                    'address',
                    'is_active',
                    'created_at'
                ],
                limit,
                offset,
                order: [['created_at', 'DESC']],
                distinct: true
            });
            return {
                total: count,
                total_pages: Math.ceil(count/limit),
                current_page: page,
                data: rows
            };
        } catch(error) {
            throw new Error(`Repository Error - getUserWithRoleStudent: ${error.message}`);
        }
    }
}
module.exports = new accountManagementRepository();