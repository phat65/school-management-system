const {Op, where} = require('sequelize');
const { Users, Admins, Lecturers, Students, Departments, Majors, Roles, UserRoles, sequelize } = require('../models');
class accountManagementRepository {
    async getUsersWithRoleAdmin(options = {}) {
        try{
            const { page = 1, limit= 10, search = null} = options;
            const offset = (page - 1) * limit;

            const whereConditions = {
                is_deleted : false
            };

            if (search) {
                whereConditions[Op.or] = [
                    { first_name: { [Op.like]: `%${search}%` } },
                    { last_name:  { [Op.like]: `%${search}%` } },
                    { email:      { [Op.like]: `%${search}%` } },
                    where(sequelize.col('Admin.admin_code'), { [Op.like]: `%${search}%` })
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
            const { page = 1, limit= 10, search = null} = options;
            const offset = (page - 1) * limit;

            const whereConditions = {
                is_deleted : false
            };

            if (search) {
                whereConditions[Op.or] = [
                    { first_name: { [Op.like]: `%${search}%` } },
                    { last_name:  { [Op.like]: `%${search}%` } },
                    { email:      { [Op.like]: `%${search}%` } },
                    where(sequelize.col('Lecturer.lecturer_code'), { [Op.like]: `%${search}%` })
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
            const { page = 1, limit= 10, search = null} = options;
            const offset = (page - 1) * limit;

            const whereConditions = {
                is_deleted : false
            };

            if (search) {
                whereConditions[Op.or] = [
                    { first_name: { [Op.like]: `%${search}%` } },
                    { last_name:  { [Op.like]: `%${search}%` } },
                    { email:      { [Op.like]: `%${search}%` } },
                    where(sequelize.col('Student.student_code'), { [Op.like]: `%${search}%` })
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


    async getUserById(userId) {
        try {
        const user = await Users.findByPk(userId, {
            where: { is_deleted: false },
            include: [
            {
                model: UserRoles,
                as: 'user_role',
                include: [
                    {
                        model: Roles,
                        as: 'role',
                        attributes: ['role_id', 'role_name', 'role_description']
                    }
                ]
            },
            {
                model: Admins,
                as: 'Admin',
                required: false,
                attributes: ['admin_code']
            },
            {
                model: Lecturers,
                as: 'Lecturer',
                required: false,
                attributes: [
                    'lecturer_code',
                    'department_id',
                    'academic_rank',
                    'degree',
                    'specialization',
                    'office_room',
                    'office_hours',
                    'is_active'
                ],
                include: [
                {
                    model: Departments,
                    as: 'department',
                    attributes: ['department_id', 'department_code', 'department_name']
                }
                ]
            },
            {
                model: Students,
                as: 'Student',
                required: false,
                attributes: [
                    'student_code',
                    'major_id',
                    'admission_year',
                    'expected_graduation_year',
                    'student_status',
                    'gpa',
                    'total_credits',
                    'academic_advisor_id'
                ],
                include: [
                {
                    model: Majors,
                    as: 'major',
                    attributes: ['major_id', 'major_code', 'major_name', 'degree_type'],
                    include: [
                    {
                        model: Departments,
                        as: 'department',
                        attributes: ['department_code', 'department_name']
                    }
                    ]
                }
                ]
            }
            ]
      });

      return user ? user.toJSON() : null;

    } catch (error) {
      throw new Error(`Repository Error - getUserById: ${error.message}`);
    }
  }

    async updateUserCommonInfo(userId, userData) {
        const transaction = await sequelize.transaction();
        try {
            const user = await Users.findByPk(userId, { transaction });

            if (!user) {
                await transaction.rollback();
                throw new Error('User not found'); 
            }

            const allowedFields = [
                'first_name',
                'last_name',
                'email',
                'date_of_birth',
                'gender',
                'phone',
                'address',
                'avatar_url',
                'is_active'
            ];

            const updateFields = {};

            allowedFields.forEach(field => {
                if (userData[field] !== undefined) {
                    updateFields[field] = userData[field];
                } 
            });

            if (userData.first_name || userData.last_name) {
                const first_name = userData.first_name || user.first_name;
                const last_name = userData.last_name || user.last_name;
                updateFields.full_name = `${first_name} ${last_name}`;
            }

            if (userData.password !== undefined && typeof userData.password === 'string' && userData.password.length > 0) {
                const bcrypt = require('bcrypt');
                const saltRounds = 10;
                const hash = await bcrypt.hash(userData.password, saltRounds);
                updateFields.password_hash = hash;
                updateFields.password_changed_at = new Date();
            }

            updateFields.updated_at = new Date();

            await user.update(updateFields, { transaction });
            await user.reload({ transaction });

            await transaction.commit();
            return user.toJSON();
        } catch (error) {
            await transaction.rollback(); 
            throw new Error(`Repository Error - updateUserCommonInfo: ${error.message}`);
        }
    }

    async updateAdminSpecificInfo(userId, adminData) {
        const transaction = await sequelize.transaction();
        try {
            const admin = await Admins.findOne({ where: { user_id: userId}, transaction});

            if(!admin) {
                await transaction.rollback();
                throw new Error('Admin record not found');
            }
            const updateFields = {};
            if (adminData.admin_code !== undefined) {
                updateFields.admin_code = adminData.admin_code;
            }

            if (Object.keys(updateFields).length > 0) {
                updateFields.updated_at = new Date();
                await admin.update(updateFields, { transaction });
            }
            await transaction.commit();

            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - updateAdminSpecificInfo: ${error.message}`);
        }
    }

    async updateLecturerSpecificInfo(userId, lecturerData) {
        const transaction = await sequelize.transaction();

        try {
        const lecturer = await Lecturers.findOne({ where: { user_id: userId } });

        if (!lecturer) {
            throw new Error('Lecturer record not found');
        }

        const allowedFields = [
            'lecturer_code',
            'department_id',
            'academic_rank',
            'degree',
            'specialization',
            'office_room',
            'office_hours',
            'is_active'
        ];

        const updateFields = {};

        allowedFields.forEach(field => {
            if (lecturerData[field] !== undefined) {
            updateFields[field] = lecturerData[field];
            }
        });

        if (Object.keys(updateFields).length > 0) {
            updateFields.updated_at = new Date();
            await lecturer.update(updateFields, { transaction });
        }

        await transaction.commit();

        return true;

        } catch (error) {
        await transaction.rollback();
        throw new Error(`Repository Error - updateLecturerSpecificInfo: ${error.message}`);
        }
    }

    async updateStudentSpecificInfo(userId, studentData) {
        const transaction = await sequelize.transaction();

        try {
        const student = await Students.findOne({ where: { user_id: userId } });

        if (!student) {
            throw new Error('Student record not found');
        }

        const allowedFields = [
            'student_code',
            'major_id',
            'admission_year',
            'expected_graduation_year',
            'student_status',
            'academic_advisor_id'
        ];

        const updateFields = {};

        allowedFields.forEach(field => {
            if (studentData[field] !== undefined) {
            updateFields[field] = studentData[field];
            }
        });

        if (Object.keys(updateFields).length > 0) {
            updateFields.updated_at = new Date();
            await student.update(updateFields, { transaction });
        }

        await transaction.commit();

        return true;

        } catch (error) {
        await transaction.rollback();
        throw new Error(`Repository Error - updateStudentSpecificInfo: ${error.message}`);
        }
    }


    async changeUserRole(userId, oldRole, newRole, newRoleData) {
        const transaction = await sequelize.transaction();

        try {
            if (oldRole === 'admin') {
                await Admins.destroy({ where: { user_id: userId }, transaction });
            } else if (oldRole === 'lecturer') {
                await Lecturers.destroy({ where: { user_id: userId }, transaction });
            } else if (oldRole === 'student') {
                await Students.destroy({ where: { user_id: userId }, transaction });
            }

            const newRoleRecord = await Roles.findOne({
                where: { role_name: newRole },
                transaction
            });

            if (!newRoleRecord) {
                throw new Error(`Role '${newRole}' not found`);
            }

            await UserRoles.update(
                { 
                    role_id: newRoleRecord.role_id,
                    updated_at: new Date()
                },
                { 
                    where: { user_id: userId },
                    transaction
                }
            );

            if (newRole === 'admin') {
                await Admins.create({
                    user_id: userId,
                    admin_code: newRoleData.admin_code
                }, { transaction });

            } else if (newRole === 'lecturer') {
                if (!newRoleData.department_id) {
                    throw new Error('department_id is required for lecturer role');
                }

                await Lecturers.create({
                    user_id: userId,
                    lecturer_code: newRoleData.lecturer_code,
                    department_id: newRoleData.department_id,
                    academic_rank: newRoleData.academic_rank || null,
                    degree: newRoleData.degree || null,
                    specialization: newRoleData.specialization || null,
                    office_room: newRoleData.office_room || null,
                    office_hours: newRoleData.office_hours || null,
                    is_active: true
                }, { transaction });

            } else if (newRole === 'student') {
                if (!newRoleData.major_id) {
                    throw new Error('major_id is required for student role');
                }

                if (!newRoleData.admission_year) {
                    throw new Error('admission_year is required for student role');
                }

                await Students.create({
                    user_id: userId,
                    student_code: newRoleData.student_code,
                    major_id: newRoleData.major_id,
                    admission_year: newRoleData.admission_year,
                    expected_graduation_year: newRoleData.expected_graduation_year || null,
                    student_status: 'active',
                    gpa: newRoleData.gpa,
                    total_credits: newRoleData.total_credits,
                    academic_advisor_id: newRoleData.academic_advisor_id || null
                }, { transaction });
            }

            await transaction.commit();

            return await this.getUserById(userId);

        } catch (error) {
        await transaction.rollback();
        throw new Error(`Repository Error - changeUserRole: ${error.message}`);
        }
    }

    async isEmailExists(email, excludeUserId = null) {
        try {
        const whereCondition = { 
            email,
            is_deleted: false
        };

        if (excludeUserId) {
            whereCondition.user_id = { [Op.ne]: excludeUserId };
        }

        const count = await Users.count({ where: whereCondition });
        return count > 0;

        } catch (error) {
            throw new Error(`Repository Error - isEmailExists: ${error.message}`);
        }
    }


    async deleteUser(userId) {
        const transaction = await sequelize.transaction();

        try{
            await Users.update(
                {
                    is_deleted: true,
                    deleted_at: new Date(),
                    is_active: false
                },
                { where: { user_id: userId }, transaction }
            );
            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - softDeleteUser: ${error.message}`);
        }
    }

    async restoreUser(userId) {
        const transaction = await sequelize.transaction();

        try {
            await Users.update(
                {
                    is_deleted: false,
                    is_active: true,
                    deleted_at: null
                },
                { where: { user_id: userId }, transaction }
            );
            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
                throw new Error(`Repository Error - restoreUser: ${error.message}`);
            }
    }

}
module.exports = new accountManagementRepository();