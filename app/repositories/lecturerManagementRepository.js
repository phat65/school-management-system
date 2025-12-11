const { Op } = require('sequelize');
const { Users, Lecturers, Departments, Roles, UserRoles, Classes, Students, sequelize } = require('../models');
const bcrypt = require('bcryptjs');
const db = require("../models");
class LecturerManagementRepository {
     async getAllLecturers(options = {}) {
        try {
            const { 
                page = 1, 
                limit = 10, 
                search = null, 
                department_id = null,
                is_active = null,
                academic_rank = null
            } = options;
            
            const offset = (page - 1) * limit;

            const whereConditions = { is_deleted: false };

            if (search) {
                whereConditions[Op.or] = [
                    { first_name: { [Op.like]: `%${search}%` } },
                    { last_name: { [Op.like]: `%${search}%` } },
                    { full_name: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } },
                    { '$Lecturer.lecturer_code$': { [Op.like]: `%${search}%` } }
                ];
            }

            const lecturerInclude = {
                model: Lecturers,
                as: 'Lecturer',
                required: true,
                attributes: [
                    'lecturer_code',
                    'department_id',
                    'academic_rank',
                    'degree',
                    'office_room',
                    'office_hours',
                    'bio',
                    'is_active',
                    'created_at',
                    'updated_at'
                ],
                include: [{
                    model: Departments,
                    as: 'department',
                    attributes: [
                        'department_id',
                        'department_code',
                        'department_name'
                    ]
                }]
            };

            // Build lecturer where conditions
            const lecturerWhere = {};
            if (department_id) lecturerWhere.department_id = department_id;
            if (is_active !== null) lecturerWhere.is_active = is_active;
            if (academic_rank) lecturerWhere.academic_rank = academic_rank;
            
            if (Object.keys(lecturerWhere).length > 0) {
                lecturerInclude.where = lecturerWhere;
            }

            const { count, rows } = await Users.findAndCountAll({
                where: whereConditions,
                include: [
                    lecturerInclude,
                    {
                        model: UserRoles,
                        as: 'user_role',
                        required: true,
                        include: [{
                            model: Roles,
                            as: 'role',
                            where: { role_name: 'lecturer' },
                            attributes: ['role_name']
                        }]
                    }
                ],
                attributes: [
                    'user_id',
                    'username',
                    'first_name',
                    'last_name',
                    'full_name',
                    'email',
                    'date_of_birth',
                    'gender',
                    'phone',
                    'address',
                    'avatar_url',
                    'is_active',
                    'created_at',
                    'updated_at'
                ],
                limit,
                offset,
                order: [
                    [{ model: Lecturers, as: 'Lecturer' }, 'academic_rank', 'DESC'],
                    ['last_name', 'ASC']
                ],
                distinct: true
            });

            return {
                total: count,
                total_pages: Math.ceil(count / limit),
                current_page: page,
                data: rows
            };
        } catch (error) {
            throw new Error(`Repository Error - getAllLecturers: ${error.message}`);
        }
    }

    async getLecturerById(userId) {
        try {
            const user = await Users.findOne({
                where: { 
                    user_id: userId,
                    is_deleted: false 
                },
                include: [
                    {
                        model: Lecturers,
                        as: 'Lecturer',
                        required: true,
                        attributes: [
                            'lecturer_code',
                            'department_id',
                            'academic_rank',
                            'degree',
                            'office_room',
                            'office_hours',
                            'bio',
                            'is_active',
                            'created_at',
                            'updated_at'
                        ],
                        include: [{
                            model: Departments,
                            as: 'department',
                            attributes: [
                                'department_id',
                                'department_code',
                                'department_name',
                                'phone',
                                'email',
                                'location'
                            ]
                        }]
                    },
                    {
                        model: UserRoles,
                        as: 'user_role',
                        include: [{
                            model: Roles,
                            as: 'role',
                            attributes: ['role_id', 'role_name']
                        }]
                    }
                ],
                attributes: [
                    'user_id',
                    'username',
                    'first_name',
                    'last_name',
                    'full_name',
                    'email',
                    'date_of_birth',
                    'gender',
                    'phone',
                    'address',
                    'avatar_url',
                    'is_active',
                    'created_at',
                    'updated_at'
                ]
            });

            return user ? user.toJSON() : null;
        } catch (error) {
            throw new Error(`Repository Error - getLecturerById: ${error.message}`);
        }
    }

    async createLecturer(userData, lecturerData) {
        const transaction = await sequelize.transaction();
        try {
            // Validate email
            const emailExists = await Users.count({
                where: { 
                    email: userData.email,
                    is_deleted: false 
                }
            });
            if (emailExists > 0) {
                throw new Error('Email already exists');
            }

            // Validate username
            const usernameExists = await Users.count({
                where: { 
                    username: userData.username,
                    is_deleted: false 
                }
            });
            if (usernameExists > 0) {
                throw new Error('Username already exists');
            }

            // Validate lecturer_code
            const codeExists = await Lecturers.count({
                where: { lecturer_code: lecturerData.lecturer_code }
            });
            if (codeExists > 0) {
                throw new Error('Lecturer code already exists');
            }

            // Validate department
            const department = await Departments.findByPk(lecturerData.department_id);
            if (!department) {
                throw new Error('Department not found');
            }
            if (!department.is_active) {
                throw new Error('Department is inactive');
            }

            // Hash password
            const password_hash = await bcrypt.hash(userData.password, 10);

            // Create user
            const user = await Users.create({
                username: userData.username,
                email: userData.email,
                password_hash,
                first_name: userData.first_name,
                last_name: userData.last_name,
                full_name: `${userData.last_name} ${userData.first_name}`,
                date_of_birth: userData.date_of_birth || null,
                gender: userData.gender || null,
                phone: userData.phone || null,
                address: userData.address || null,
                avatar_url: userData.avatar_url || null,
                is_active: true
            }, { transaction });

            // Create lecturer record
            await Lecturers.create({
                user_id: user.user_id,
                lecturer_code: lecturerData.lecturer_code,
                department_id: lecturerData.department_id,
                academic_rank: lecturerData.academic_rank || null,
                degree: lecturerData.degree || null,
                office_room: lecturerData.office_room || null,
                office_hours: lecturerData.office_hours || null,
                bio: lecturerData.bio || null,
                is_active: true
            }, { transaction });

            // Assign role
            const lecturerRole = await Roles.findOne({
                where: { role_name: 'lecturer', is_active: true }
            });
            
            if (!lecturerRole) {
                throw new Error('Lecturer role not found');
            }

            await UserRoles.create({
                user_id: user.user_id,
                role_id: lecturerRole.role_id,
                is_active: true
            }, { transaction });

            await transaction.commit();
            return await this.getLecturerById(user.user_id);
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - createLecturer: ${error.message}`);
        }
    }

    async updateLecturer(userId, userData, lecturerData) {
        const transaction = await sequelize.transaction();
        try {
            const user = await Users.findOne({
                where: { 
                    user_id: userId,
                    is_deleted: false 
                },
                include: [{
                    model: Lecturers,
                    as: 'Lecturer',
                    required: true
                }],
                transaction
            });

            if (!user) {
                throw new Error('Lecturer not found');
            }

            // Validate email if changed
            if (userData.email && userData.email !== user.email) {
                const emailExists = await Users.count({
                    where: { 
                        email: userData.email,
                        is_deleted: false,
                        user_id: { [Op.ne]: userId }
                    }
                });
                if (emailExists > 0) {
                    throw new Error('Email already exists');
                }
            }

            // Validate lecturer_code if changed
            if (lecturerData.lecturer_code && 
                lecturerData.lecturer_code !== user.Lecturer.lecturer_code) {
                const codeExists = await Lecturers.count({
                    where: { 
                        lecturer_code: lecturerData.lecturer_code,
                        user_id: { [Op.ne]: userId }
                    }
                });
                if (codeExists > 0) {
                    throw new Error('Lecturer code already exists');
                }
            }

            // Validate department if changed
            if (lecturerData.department_id && 
                lecturerData.department_id !== user.Lecturer.department_id) {
                const department = await Departments.findByPk(lecturerData.department_id);
                if (!department || !department.is_active) {
                    throw new Error('Department not found or inactive');
                }
            }

            // Update user common info
            const userUpdateFields = {};
            const allowedUserFields = [
                'first_name', 'last_name', 'email', 'date_of_birth',
                'gender', 'phone', 'address', 'avatar_url', 'is_active'
            ];

            allowedUserFields.forEach(field => {
                if (userData[field] !== undefined) {
                    userUpdateFields[field] = userData[field];
                }
            });

            // Auto-update full_name
            if (userData.first_name || userData.last_name) {
                const first_name = userData.first_name || user.first_name;
                const last_name = userData.last_name || user.last_name;
                userUpdateFields.full_name = `${last_name} ${first_name}`;
            }

            // Update password if provided
            if (userData.password) {
                userUpdateFields.password_hash = await bcrypt.hash(userData.password, 10);
                userUpdateFields.password_changed_at = new Date();
            }

            if (Object.keys(userUpdateFields).length > 0) {
                await user.update(userUpdateFields, { transaction });
            }

            // Update lecturer specific info
            const lecturerUpdateFields = {};
            const allowedLecturerFields = [
                'lecturer_code', 'department_id', 'academic_rank',
                'degree', 'office_room', 'office_hours', 'bio', 'is_active'
            ];

            allowedLecturerFields.forEach(field => {
                if (lecturerData[field] !== undefined) {
                    lecturerUpdateFields[field] = lecturerData[field];
                }
            });

            if (Object.keys(lecturerUpdateFields).length > 0) {
                await user.Lecturer.update(lecturerUpdateFields, { transaction });
            }

            await transaction.commit();
            return await this.getLecturerById(userId);
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - updateLecturer: ${error.message}`);
        }
    }

    async deleteLecturer(userId) {
        const transaction = await sequelize.transaction();
        try {
            const user = await Users.findOne({
                where: { 
                    user_id: userId,
                    is_deleted: false 
                },
                include: [{
                    model: Lecturers,
                    as: 'Lecturer',
                    required: true
                }],
                transaction
            });

            if (!user) {
                throw new Error('Lecturer not found');
            }

            // Check if lecturer is teaching any active classes
            const activeClasses = await Classes.count({
                where: { 
                    lecturer_id: userId,
                    class_status: { [Op.in]: ['open', 'in_progress'] }
                },
                transaction
            });
            
            if (activeClasses > 0) {
                throw new Error('Cannot delete lecturer who is teaching active classes');
            }

            // Check if lecturer is department head
            const isDeptHead = await Departments.count({
                where: { head_lecturer_id: userId },
                transaction
            });
            
            if (isDeptHead > 0) {
                throw new Error('Cannot delete lecturer who is a department head');
            }

            // Check if lecturer is academic advisor
            const hasAdvisees = await Students.count({
                where: { academic_advisor_id: userId },
                transaction
            });
            
            if (hasAdvisees > 0) {
                throw new Error('Cannot delete lecturer who is an academic advisor');
            }

            // Soft delete
            await user.update({
                is_deleted: true,
                deleted_at: new Date(),
                is_active: false
            }, { transaction });

            // Deactivate lecturer record
            await user.Lecturer.update({
                is_active: false
            }, { transaction });

            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - deleteLecturer: ${error.message}`);
        }
    }

    async getLecturersByDepartment(departmentId, options = {}) {
        try {
            return await this.getAllLecturers({
                ...options,
                department_id: departmentId
            });
        } catch (error) {
            throw new Error(`Repository Error - getLecturersByDepartment: ${error.message}`);
        }
    }
     async getClassInfo(classId) {
        return await db.Class.findOne({
            where: { id: classId },
            raw: true
        });
    }

     async getStudentsByClass(classId) {
        return await db.StudentClass.findAll({
            where: { class_id: classId },
            include: [
                {
                    model: db.Student,
                    attributes: ["student_id", "full_name", "email"]
                }
            ],
            raw: true,
            nest: true
        });
    }
    async getClassById(classId) {
        const query = `
            SELECT 
                c.class_id,
                c.class_name,
                c.lecturer_id,
                c.course_id,
                co.course_code,
                co.course_name,
                s.semester_name
            FROM Classes c
            JOIN Courses co ON co.course_id = c.course_id
            JOIN Semesters s ON s.semester_id = c.semester_id
            WHERE c.class_id = ?
        `;

        const result = await db.sequelize.query(query, {
            replacements: [classId],
            type: db.Sequelize.QueryTypes.SELECT
        });

        return result[0] || null;
    }

    // Lấy danh sách sinh viên trong lớp
    async getStudentsInClass(classId) {
    try {
        const query = `
            SELECT 
                -- User info
                u.user_id AS student_id,
                u.first_name,
                u.last_name,
                u.full_name,
                u.date_of_birth,
                u.email,

                -- Student info
                s.student_code,
                m.major_name,

                -- Attendance from Enrollment
                e.attendance_rate,
                e.total_sessions,
                e.attended_sessions,

                -- Grades
                g.midterm_grade AS midterm,
                g.final_grade AS final,
                g.total_grade AS total,
                g.letter_grade AS letter,
                g.gpa_value AS gpa,
                e.notes

            FROM Enrollment e
            JOIN Students s ON s.user_id = e.student_id
            JOIN Users u ON u.user_id = s.user_id
            LEFT JOIN Majors m ON m.major_id = s.major_id
            LEFT JOIN Grades g ON g.enrollment_id = e.enrollment_id

            WHERE e.class_id = :class_id
        `;

        const [results] = await db.sequelize.query(query, {
            replacements: { class_id: classId },
        });

        return {
            success: true,
            className: "Class " + classId,
            data: results
        };

    } catch (error) {
        console.error("Repository Error - getStudentsInClass:", error);
        return {
            success: false,
            message: error.message,
            data: []
        };
    }
}


}
module.exports = new LecturerManagementRepository()