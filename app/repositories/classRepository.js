const { Op } = require('sequelize');
const { Classes, Courses, Semesters, Lecturers, Users, Departments, Enrollment, Students, Majors, ClassLecturers, sequelize } = require('../models');
const ScheduleService = require('../services/scheduleService');

class ClassRepository {
    async getAllClasses(options = {}) {
        try {
            const { 
                page = 1, 
                limit = 10, 
                search = null,
                course_id = null,
                semester_id = null,
                lecturer_id = null,
                department_id = null,
                class_status = null,
                class_type = null,
                is_primary = null
            } = options;
            
            const offset = (page - 1) * limit;
            const whereConditions = {};

            if (search) {
                whereConditions[Op.or] = [
                    { class_code: { [Op.like]: `%${search}%` } },
                    { class_name: { [Op.like]: `%${search}%` } }
                ];
            }

            if (course_id) whereConditions.course_id = course_id;
            if (semester_id) whereConditions.semester_id = semester_id;
            if (class_status) whereConditions.class_status = class_status;
            if (class_type) whereConditions.class_type = class_type;

            const classLecturerWhere = {
                is_active: true,
                ...(lecturer_id && { lecturer_id }),
                ...(is_primary !== null && { is_primary })
            };

            const includeOptions = [
                {
                    model: Courses,
                    as: 'course',
                    attributes: ['course_id', 'course_code', 'course_name', 'credits', 'department_id'],
                    include: [{
                        model: Departments,
                        as: 'department',
                        attributes: ['department_id', 'department_code', 'department_name']
                    }]
                },
                {
                    model: Semesters,
                    as: 'semester',
                    attributes: ['semester_id', 'semester_code', 'semester_name', 'academic_year']
                },
                {
                    model: ClassLecturers,
                    as: 'class_lecturer',
                    required: !!lecturer_id,
                    where: classLecturerWhere,
                    include: [{
                        model: Lecturers,
                        as: 'lecturer',
                        attributes: ['user_id', 'lecturer_code', 'department_id'],
                        include: [{
                            model: Users,
                            as: 'user',
                            attributes: ['first_name', 'last_name', 'full_name', 'email']
                        }]
                    }]
                }
            ];

            if (department_id) {
                includeOptions[0].include[0].where = { department_id };
            }

            const { count, rows } = await Classes.findAndCountAll({
                where: whereConditions,
                include: includeOptions,
                limit,
                offset,
                order: [['created_at', 'DESC']],
                distinct: true
            });

            return {
                total: count,
                total_pages: Math.ceil(count / limit),
                current_page: page,
                data: rows
            };
        } catch (error) {
            throw new Error(`Repository Error - getAllClasses: ${error.message}`);
        }
    }

    /**
     * Calculate actual enrollment count from Enrollment table
     * This is the source of truth, not the Classes.current_enrollment field
     */
    async getActualEnrollmentCount(classId) {
        try {
            const count = await Enrollment.count({
                where: {
                    class_id: classId,
                    enrollment_status: { [Op.ne]: 'dropped' }
                }
            });
            return count;
        } catch (error) {
            console.error(`Repository Error - getActualEnrollmentCount: ${error.message}`);
            return 0;
        }
    }

    async getClassById(classId) {
        try {
            const classData = await Classes.findOne({
                where: { class_id: classId },
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        include: [{
                            model: Departments,
                            as: 'department',
                            attributes: ['department_id', 'department_code', 'department_name']
                        }]
                    },
                    {
                        model: Semesters,
                        as: 'semester'
                    },
                    {
                        model: ClassLecturers,
                        as: 'class_lecturer',
                        required: false,
                        include: [
                            {
                                model: Lecturers,
                                as: 'lecturer',
                                include: [{
                                    model: Users,
                                    as: 'user',
                                    attributes: ['user_id', 'first_name', 'last_name', 'full_name', 'email', 'phone']
                                }]
                            }
                        ]
                    }
                ]
            });

            return classData ? classData.toJSON() : null;
        } catch (error) {
            throw new Error(`Repository Error - getClassById: ${error.message}`);
        }
    }

    async createClass(classData, creatorId, creatorDepartmentId = null) {
        const transaction = await sequelize.transaction();
        try {
            const codeExists = await Classes.count({
                where: { class_code: classData.class_code }
            });
            if (codeExists > 0) {
                throw new Error('Class code already exists');
            }

            const course = await Courses.findOne({
                where: { course_id: classData.course_id, is_active: true },
                include: [{
                    model: Departments,
                    as: 'department'
                }]
            });
            if (!course) {
                throw new Error('Course not found or inactive');
            }

            if (creatorDepartmentId && course.department_id !== creatorDepartmentId) {
                throw new Error('You can only create classes for courses in your department');
            }

            const semester = await Semesters.findByPk(classData.semester_id);
            if (!semester) {
                throw new Error('Semester not found');
            }

            const newClass = await Classes.create({
                course_id: classData.course_id,
                semester_id: classData.semester_id,
                class_code: classData.class_code,
                class_name: classData.class_name || null,
                max_capacity: classData.max_capacity || 50,
                current_enrollment: 0,
                class_type: classData.class_type || 'regular',
                class_status: classData.class_status || 'planning',
                start_date: classData.start_date,
                end_date: classData.end_date,
                notes: classData.notes || null,
                created_by: creatorId
            }, { transaction });

            // Lecturers are managed separately - no longer created with class

            await transaction.commit();
            return await this.getClassById(newClass.class_id);
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - createClass: ${error.message}`);
        }
    }

    async updateClass(classId, classData, updaterDepartmentId = null, updaterId = null) {
        const transaction = await sequelize.transaction();
        try {
            const classRecord = await Classes.findOne({
                where: { class_id: classId },
                include: [{
                    model: Courses,
                    as: 'course',
                    attributes: ['department_id']
                }],
                transaction
            });

            if (!classRecord) {
                throw new Error('Class not found');
            }

            if (updaterDepartmentId && classRecord.course.department_id !== updaterDepartmentId) {
                throw new Error('You can only update classes from your department');
            }

            if (classData.class_code && classData.class_code !== classRecord.class_code) {
                const codeExists = await Classes.count({
                    where: { 
                        class_code: classData.class_code,
                        class_id: { [Op.ne]: classId }
                    }
                });
                if (codeExists > 0) {
                    throw new Error('Class code already exists');
                }
            }

            const oldStatus = classRecord.class_status;
            const newStatus = classData.class_status;

            const updateFields = {};
            const allowedFields = [
                'class_code', 'class_name', 'max_capacity',
                'class_type', 'class_status', 'start_date', 'end_date',
                'notes'
            ];

            allowedFields.forEach(field => {
                if (classData[field] !== undefined) {
                    updateFields[field] = classData[field];
                }
            });

            if (Object.keys(updateFields).length > 0) {
                await classRecord.update(updateFields, { transaction });
            }

            if (newStatus && newStatus !== oldStatus) {
                await this._updateEnrollmentStatusByClassStatus(classId, oldStatus, newStatus, transaction);
            }

            // Lecturers are managed separately - no longer updated with class

            await transaction.commit();
            return await this.getClassById(classId);
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - updateClass: ${error.message}`);
        }
    }

    async _updateEnrollmentStatusByClassStatus(classId, oldStatus, newStatus, transaction) {
        try {
            switch (newStatus) {
                case 'planning':
                case 'open':
                case 'in_progress':
                    await Enrollment.update(
                        { enrollment_status: 'enrolled' },
                        {
                            where: { 
                                class_id: classId,
                                enrollment_status: { [Op.ne]: 'dropped' }
                            },
                            transaction
                        }
                    );
                    return;
                
                case 'completed':
                    await Enrollment.update(
                        { enrollment_status: 'completed' },
                        {
                            where: { 
                                class_id: classId,
                                enrollment_status: { [Op.ne]: 'dropped' }
                            },
                            transaction
                        }
                    );
                    return;
                
                case 'cancelled':
                    await Enrollment.update(
                        { enrollment_status: 'dropped' },
                        {
                            where: { 
                                class_id: classId,
                                enrollment_status: { [Op.ne]: 'dropped' }
                            },
                            transaction
                        }
                    );
                    return;
                
                default:
                    return;
            }
        } catch (error) {
            console.error('Error updating enrollment status:', error);
            throw new Error(`Failed to update enrollment status: ${error.message}`);
        }
    }

    async deleteClass(classId, deleterDepartmentId = null) {
        const transaction = await sequelize.transaction();
        try {
            const classRecord = await Classes.findOne({
                where: { class_id: classId },
                include: [{
                    model: Courses,
                    as: 'course',
                    attributes: ['department_id']
                }],
                transaction
            });

            if (!classRecord) {
                await transaction.rollback();
                return { success: false, message: 'Class not found' };
            }

            if (deleterDepartmentId && classRecord.course.department_id !== deleterDepartmentId) {
                await transaction.rollback();
                return { success: false, message: 'Permission denied' };
            }

            // Soft delete: set status to cancelled
            await classRecord.update({
                class_status: 'cancelled'
            }, { transaction });

            // Update all enrollments to dropped status
            await Enrollment.update(
                { enrollment_status: 'dropped' },
                {
                    where: { class_id: classId },
                    transaction
                }
            );

            await transaction.commit();
            return {
                success: true,
                message: 'Class cancelled successfully',
                data: classRecord
            };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - deleteClass: ${error.message}`);
        }
    }

    async restoreClass(classId, deleterDepartmentId = null) {
        const transaction = await sequelize.transaction();
        try {
            const classData = await Classes.findOne({
                where: { class_id: classId },
                include: [{
                    model: Courses,
                    as: 'course',
                    attributes: ['department_id']
                }],
                transaction
            });
            
            if (!classData) {
                await transaction.rollback();
                return { success: false, message: 'Class not found' };
            }

            if (deleterDepartmentId && classData.course) {
                if (classData.course.department_id !== deleterDepartmentId) {
                    await transaction.rollback();
                    return { success: false, message: 'Permission denied' };
                }
            }

            // Restore class to planning status
            await classData.update({
                class_status: 'planning'
            }, { transaction });

            // Restore all enrollments except those individually dropped
            // Update only those NOT in dropped status back to enrolled
            await Enrollment.update(
                { enrollment_status: 'enrolled' },
                {
                    where: {
                        class_id: classId,
                        enrollment_status: {
                            [Op.ne]: 'dropped'
                        }
                    },
                    transaction
                }
            );

            await transaction.commit();
            return {
                success: true,
                message: 'Class restored successfully',
                data: classData
            };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - restoreClass: ${error.message}`);
        }
    }

    async getClassesByLecturer(lecturerId, options = {}) {
        try {
            const { semester_id = null, class_status = null, is_primary = null } = options;

            const classWhere = {};
            if (semester_id) classWhere.semester_id = semester_id;
            if (class_status) classWhere.class_status = class_status;

            const classLecturerWhere = {
                lecturer_id: lecturerId,
                is_active: true
            };
            
            // Filter by is_primary if specified
            if (is_primary !== null) {
                classLecturerWhere.is_primary = is_primary;
            }

            return await ClassLecturers.findAll({
                where: classLecturerWhere,
                include: [{
                    model: Classes,
                    as: 'class',
                    where: Object.keys(classWhere).length > 0 ? classWhere : undefined,
                    include: [
                        { 
                            model: Courses, 
                            as: 'course', 
                            attributes: ['course_id', 'course_code', 'course_name', 'credits'] 
                        },
                        { 
                            model: Semesters, 
                            as: 'semester', 
                            attributes: ['semester_id', 'semester_code', 'semester_name'] 
                        }
                    ]
                }],
                order: [[{ model: Classes, as: 'class' }, 'start_date', 'DESC']]
            });
        } catch (error) {
            throw new Error(`Repository Error - getClassesByLecturer: ${error.message}`);
        }
    }

    async getClassesByDepartment(departmentId, options = {}) {
        try {
            const { semester_id = null, class_status = null } = options;
            const whereConditions = {};

            if (semester_id) whereConditions.semester_id = semester_id;
            if (class_status) whereConditions.class_status = class_status;

            return await Classes.findAll({
                where: whereConditions,
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        where: { department_id: departmentId },
                        attributes: ['course_id', 'course_code', 'course_name', 'credits']
                    },
                    {
                        model: Semesters,
                        as: 'semester',
                        attributes: ['semester_id', 'semester_code', 'semester_name']
                    },
                    {
                        model: ClassLecturers,
                        as: 'class_lecturer',
                        where: { is_active: true },
                        required: false,
                        include: [{
                            model: Lecturers,
                            as: 'lecturer',
                            attributes: ['user_id', 'lecturer_code'],
                            include: [{
                                model: Users,
                                as: 'user',
                                attributes: ['first_name', 'last_name', 'full_name']
                            }]
                        }]
                    }
                ],
                order: [['created_at', 'DESC']]
            });
        } catch (error) {
            throw new Error(`Repository Error - getClassesByDepartment: ${error.message}`);
        }
    }

    async getClassesByStudent(studentId, options = {}) {
        try {
            const { semester_id = null, enrollment_status = 'enrolled' } = options;

            const enrollmentWhere = { 
                student_id: studentId,
                enrollment_status: enrollment_status 
            };

            if (semester_id) {
                // Will filter by semester through class include
            }

            const enrollments = await Enrollment.findAll({
                where: enrollmentWhere,
                include: [{
                    model: Classes,
                    as: 'class',
                    where: semester_id ? { semester_id } : undefined,
                    required: true,
                    include: [
                        {
                            model: Courses,
                            as: 'course',
                            attributes: ['course_id', 'course_code', 'course_name', 'credits']
                        },
                        {
                            model: Semesters,
                            as: 'semester',
                            attributes: ['semester_id', 'semester_code', 'semester_name', 'academic_year']
                        },
                        {
                            model: ClassLecturers,
                            as: 'class_lecturer',
                            where: { is_active: true },
                            required: false,
                            include: [{
                                model: Lecturers,
                                as: 'lecturer',
                                attributes: ['user_id', 'lecturer_code'],
                                include: [{
                                    model: Users,
                                    as: 'user',
                                    attributes: ['first_name', 'last_name', 'full_name', 'email']
                                }]
                            }]
                        }
                    ]
                }],
                attributes: [
                    'enrollment_id',
                    'class_id',
                    'enrollment_status',
                    'enrollment_type',
                    'total_grade',
                    'letter_grade',
                    'attendance_rate'
                ],
                order: [[{ model: Classes, as: 'class' }, 'start_date', 'DESC']]
            });

            return enrollments;
        } catch (error) {
            throw new Error(`Repository Error - getClassesByStudent: ${error.message}`);
        }
    }

    async addStudentsToClass(classId, studentIds, enrollmentType = 'regular') {
        const transaction = await sequelize.transaction();
        try {
            const classRecord = await Classes.findOne({
                where: { class_id: classId },
                transaction,
                lock: transaction.LOCK.UPDATE
            });
            
            if (!classRecord) {
                throw new Error('Class not found');
            }

            const results = { success: [], failed: [] };
            let currentEnrollment = classRecord.current_enrollment || 0;
            const maxCapacity = classRecord.max_capacity || 0;

            for (const userId of studentIds) {
                try {
                    if (!userId || isNaN(userId)) {
                        results.failed.push({
                            student_id: userId,
                            reason: 'Invalid user ID'
                        });
                        continue;
                    }

                    if (currentEnrollment >= maxCapacity) {
                        results.failed.push({
                            student_id: userId,
                            reason: 'Class is full'
                        });
                        continue;
                    }

                    const student = await Students.findOne({
                        where: { user_id: userId },
                        attributes: ['user_id', 'student_code'],
                        transaction
                    });

                    if (!student) {
                        results.failed.push({
                            student_id: userId,
                            reason: 'Student profile not found'
                        });
                        continue;
                    }

                    const user = await Users.findOne({
                        where: { 
                            user_id: userId,
                            is_active: true,
                            is_deleted: false
                        },
                        transaction
                    });

                    if (!user) {
                        results.failed.push({
                            student_id: userId,
                            reason: 'User not found or inactive'
                        });
                        continue;
                    }

                    const existingEnrollment = await Enrollment.findOne({
                        where: {
                            student_id: userId,
                            class_id: classId
                        },
                        transaction
                    });

                    if (existingEnrollment) {
                        if (existingEnrollment.enrollment_status === 'dropped') {
                            await existingEnrollment.update({
                                enrollment_status: 'enrolled',
                                enrollment_type: enrollmentType
                            }, { transaction });

                            currentEnrollment++;
                            await classRecord.increment('current_enrollment', { by: 1, transaction });

                            results.success.push({
                                student_id: userId,
                                message: 'Re-enrolled successfully'
                            });
                            continue;
                        } else {
                            results.failed.push({
                                student_id: userId,
                                reason: 'Already enrolled'
                            });
                            continue;
                        }
                    }

                    await Enrollment.create({
                        student_id: userId,
                        class_id: classId,
                        enrollment_status: 'enrolled',
                        enrollment_type: enrollmentType
                    }, { transaction });

                    currentEnrollment++;
                    await classRecord.increment('current_enrollment', { by: 1, transaction });

                    results.success.push({
                        student_id: userId,
                        message: 'Successfully enrolled'
                    });

                } catch (err) {
                    console.error(`[Enrollment Error] User ${userId}:`, err.message);
                    results.failed.push({
                        student_id: userId,
                        reason: err.message || 'Unknown error'
                    });
                }
            }

            await transaction.commit();
            
            if (results.success.length > 0) {
                try {
                    await ScheduleService._syncClassSessions(classId);
                } catch (syncErr) {
                    console.error(`[Sync Warning] Failed to update total_sessions for class ${classId}:`, syncErr.message);
                }
            }
            
            return results;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - addStudentsToClass: ${error.message}`);
        }
    }

    async removeStudentFromClass(classId, userId) {
        const transaction = await sequelize.transaction();
        try {
            const studentRecord = await Students.findOne({
                where: { user_id: userId },
                attributes: ['user_id', 'student_code'],
                transaction
            });

            if (!studentRecord) {
                throw new Error('Student profile not found');
            }

            const enrollment = await Enrollment.findOne({
                where: {
                    student_id: userId,
                    class_id: classId
                },
                transaction
            });

            if (!enrollment) {
                await transaction.commit();
                return true;
            }

            await enrollment.update({
                enrollment_status: 'dropped',
                enrollment_type: 'dropped'
            }, { transaction });

            const classRecord = await Classes.findByPk(classId, { transaction });
            if (classRecord && classRecord.current_enrollment > 0) {
                await classRecord.decrement('current_enrollment', { transaction });
            }

            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - removeStudentFromClass: ${error.message}`);
        }
    }

    async getClassStudents(classId, departmentId = null, options = {}) {
    try {
        const { page = 1, limit = 100 } = options;
        const offset = (page - 1) * limit;

        if (departmentId) {
            const classRecord = await Classes.findOne({
                where: { class_id: classId },
                include: [{
                    model: Courses,
                    as: 'course',
                    attributes: ['department_id'],
                    where: { department_id: departmentId }
                }]
            });

            if (!classRecord) {
                throw new Error('Class not found or does not belong to your department');
            }
        }

        const whereConditions = { class_id: classId };
        const includeOptions = [
            {
                model: Students,
                as: 'student',
                required: true,
                include: [
                    {
                        model: Users,
                        as: 'user',
                        attributes: ['user_id', 'username', 'first_name', 'last_name', 'full_name', 'email', 'phone'],
                        where: { is_deleted: false }
                    },
                    {
                        model: Majors,
                        as: 'major',
                        attributes: ['major_id', 'major_code', 'major_name', 'department_id'],
                        include: [{
                            model: Departments,
                            as: 'department',
                            attributes: ['department_id', 'department_code', 'department_name']
                        }]
                    }
                ]
            }
        ];
        
        const { count, rows } = await Enrollment.findAndCountAll({
            where: whereConditions,
            include: includeOptions,
            attributes: [
                'enrollment_id',
                'student_id',
                'class_id',
                'enrollment_status',
                'enrollment_type',
                'attendance_rate',
                'attendance_grade',
                'mini_test_grade',
                'assignment_grade',
                'lab_work_grade',
                'midterm_grade',
                'final_grade',
                'total_grade',
                'letter_grade',
                'gpa_value',
                'notes',
                'created_at'
            ],
            limit,
            offset,
            order: [
                [{ model: Students, as: 'student' }, { model: Users, as: 'user' }, 'last_name', 'ASC']
            ],
            distinct: true
        });

        return {
            total: count,
            page,
            limit,
            total_pages: Math.ceil(count / limit),
            data: rows.map(e => {
                const enrollment = e.toJSON();
                return {
                    ...enrollment,
                    grades: {   
                        mini: enrollment.mini_test_grade,
                        assignment: enrollment.assignment_grade,
                        lab: enrollment.lab_work_grade,
                        midterm: enrollment.midterm_grade,
                        final: enrollment.final_grade,
                        total: enrollment.total_grade,
                        letter: enrollment.letter_grade,
                        gpa: enrollment.gpa_value
                    }
                };
            })
        };
    } catch (error) {
        throw new Error(`Repository Error - getClassStudents: ${error.message}`);
    }
}

    async getAvailableStudents(departmentId = null, options = {}) {
        try {
            const { 
                search = null, 
                major_id = null, 
                admission_year = null,
                exclude_class_id = null
            } = options;

            const whereConditions = { is_active: true, is_deleted: false };

            // Search by name and email in Users table
            if (search) {
                whereConditions[Op.or] = [
                    { first_name: { [Op.like]: `%${search}%` } },
                    { last_name: { [Op.like]: `%${search}%` } },
                    { full_name: { [Op.like]: `%${search}%` } },
                    { email: { [Op.like]: `%${search}%` } }
                ];
            }

            const studentWhere = {};
            if (admission_year) studentWhere.admission_year = admission_year;

            const majorWhere = {};
            if (major_id) majorWhere.major_id = major_id;
            if (departmentId) majorWhere.department_id = departmentId;

            const students = await Users.findAll({
                where: whereConditions,
                include: [
                    {
                        model: Students,
                        as: 'student',
                        required: true,
                        where: Object.keys(studentWhere).length > 0 ? studentWhere : undefined,
                        attributes: ['student_code', 'major_id', 'admission_year', 'student_status'],
                        include: [{
                            model: Majors,
                            as: 'major',
                            required: true,
                            where: Object.keys(majorWhere).length > 0 ? majorWhere : undefined,
                            attributes: ['major_id', 'major_code', 'major_name', 'department_id'],
                            include: [{
                                model: Departments,
                                as: 'department',
                                attributes: ['department_id', 'department_code', 'department_name']
                            }]
                        }]
                    }
                ],
                attributes: ['user_id', 'username', 'first_name', 'last_name', 'full_name', 'email'],
                order: [['last_name', 'ASC']],
            });

            let filteredStudents = students;
            if (search) {
                filteredStudents = students.filter(s => {
                    const fullName = (s.full_name || '').toLowerCase();
                    const email = (s.email || '').toLowerCase();
                    const studentCode = (s.student?.student_code || '').toLowerCase();
                    const searchLower = search.toLowerCase();
                    
                    // Match by name, email, or student code
                    return fullName.includes(searchLower) || 
                           email.includes(searchLower) || 
                           studentCode.includes(searchLower);
                });
            }

            if (exclude_class_id) {
                const enrolledStudents = await Enrollment.findAll({
                    where: {
                        class_id: exclude_class_id
                    },
                    attributes: ['student_id'],
                    raw: true
                });

                const enrolledUserIds = new Set(enrolledStudents.map(e => e.student_id));
                return filteredStudents.filter(s => !enrolledUserIds.has(s.user_id));
            }

            return filteredStudents; 
        } catch (error) {
            throw new Error(`Repository Error - getAvailableStudents: ${error.message}`);
        }
    }

    async updateEnrollmentType(classId, studentId, payload = {}) {
        const { enrollment_type, enrollment_status } = payload;
        const transaction = await sequelize.transaction();
        
        try {
            const studentRecord = await Students.findOne({
                where: { user_id: studentId },
                attributes: ['user_id', 'student_code'],
                transaction
            });

            if (!studentRecord) {
                throw new Error('Student profile not found');
            }

            const enrollment = await Enrollment.findOne({
                where: {
                    student_id: studentId,
                    class_id: classId
                },
                order: [['created_at', 'DESC']],
                transaction
            });

            if (!enrollment) {
                throw new Error('Enrollment not found for this student in the class');
            }

            const classRecord = await Classes.findOne({
                where: { class_id: classId },
                transaction,
                lock: transaction.LOCK.UPDATE
            });

            if (!classRecord) {
                throw new Error('Class not found');
            }

            const prevStatus = enrollment.enrollment_status;
            const prevType = enrollment.enrollment_type;

            const updateFields = {};
            
            if (typeof enrollment_type !== 'undefined' && enrollment_type !== prevType) {
                updateFields.enrollment_type = enrollment_type;
            }
            
            if (typeof enrollment_status !== 'undefined' && enrollment_status !== prevStatus) {
                updateFields.enrollment_status = enrollment_status;
                
                const currentEnrollment = classRecord.current_enrollment || 0;
                const maxCapacity = classRecord.max_capacity || 0;
                
                if (prevStatus === 'enrolled' && enrollment_status === 'dropped') {
                    const newCount = Math.max(0, currentEnrollment - 1);
                    await classRecord.update({ current_enrollment: newCount }, { transaction });
                }
                else if (prevStatus === 'dropped' && enrollment_status === 'enrolled') {
                    if (currentEnrollment >= maxCapacity) {
                        throw new Error('Class is full. Cannot re-enroll student.');
                    }
                    await classRecord.update({ current_enrollment: currentEnrollment + 1 }, { transaction });
                }
                else if (prevStatus === 'dropped' && enrollment_status === 'completed') {
                    if (currentEnrollment >= maxCapacity) {
                        throw new Error('Class is full. Cannot change status to completed.');
                    }
                    await classRecord.update({ current_enrollment: currentEnrollment + 1 }, { transaction });
                }
                else if (prevStatus === 'completed' && enrollment_status === 'dropped') {
                    const newCount = Math.max(0, currentEnrollment - 1);
                    await classRecord.update({ current_enrollment: newCount }, { transaction });
                }
            }

            if (Object.keys(updateFields).length > 0) {
                await enrollment.update(updateFields, { transaction });
            }

            await transaction.commit();
            return true;
            
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - updateEnrollmentType: ${error.message}`);
        }
    }

    async addLecturerToClass(classId, lecturerId, isPrimary = false) {
        const transaction = await sequelize.transaction();
        try {
            // Check if lecturer exists
            const lecturer = await Lecturers.findOne({
                where: { user_id: lecturerId },
                transaction
            });

            if (!lecturer) {
                await transaction.rollback();
                return { success: false, message: 'Lecturer not found' };
            }

            // Check if already assigned
            const existing = await ClassLecturers.findOne({
                where: {
                    class_id: classId,
                    lecturer_id: lecturerId
                },
                transaction
            });

            if (existing) {
                await transaction.rollback();
                return { success: false, message: 'Lecturer already assigned to this class' };
            }

            // If adding as primary, unset other primary lecturers
            if (isPrimary) {
                await ClassLecturers.update(
                    { is_primary: false },
                    {
                        where: {
                            class_id: classId,
                            is_primary: true
                        },
                        transaction
                    }
                );
            }

            // Create new assignment
            const classLecturer = await ClassLecturers.create({
                class_id: classId,
                lecturer_id: lecturerId,
                is_primary: isPrimary,
                is_active: true
            }, { transaction });

            await transaction.commit();
            return {
                success: true,
                message: 'Lecturer added successfully',
                data: classLecturer
            };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - addLecturerToClass: ${error.message}`);
        }
    }

    async removeLecturerFromClass(classId, lecturerId) {
        const transaction = await sequelize.transaction();
        try {
            const classLecturer = await ClassLecturers.findOne({
                where: {
                    class_id: classId,
                    lecturer_id: lecturerId
                },
                transaction
            });

            if (!classLecturer) {
                await transaction.rollback();
                return { success: false, message: 'Lecturer assignment not found' };
            }

            // Soft delete by setting is_active to false
            await classLecturer.update({ is_active: false }, { transaction });

            await transaction.commit();
            return {
                success: true,
                message: 'Lecturer removed successfully'
            };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - removeLecturerFromClass: ${error.message}`);
        }
    }

    async updateClassLecturer(classId, lecturerId, updates = {}) {
        const transaction = await sequelize.transaction();
        try {
            const classLecturer = await ClassLecturers.findOne({
                where: {
                    class_id: classId,
                    lecturer_id: lecturerId,
                    is_active: true
                },
                transaction
            });

            if (!classLecturer) {
                await transaction.rollback();
                return { success: false, message: 'Lecturer assignment not found' };
            }

            // If setting as primary, unset other primary lecturers
            if (updates.is_primary === true) {
                await ClassLecturers.update(
                    { is_primary: false },
                    {
                        where: {
                            class_id: classId,
                            is_primary: true,
                            class_lecturer_id: { [Op.ne]: classLecturer.class_lecturer_id }
                        },
                        transaction
                    }
                );
            }

            // Update the lecturer
            await classLecturer.update(updates, { transaction });

            await transaction.commit();
            return {
                success: true,
                message: 'Lecturer updated successfully',
                data: classLecturer
            };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - updateClassLecturer: ${error.message}`);
        }
    }

    async restoreLecturerToClass(classId, lecturerId) {
        const transaction = await sequelize.transaction();
        try {
            const classLecturer = await ClassLecturers.findOne({
                where: {
                    class_id: classId,
                    lecturer_id: lecturerId,
                    is_active: false
                },
                transaction
            });

            if (!classLecturer) {
                await transaction.rollback();
                return { success: false, message: 'Deactivated lecturer assignment not found' };
            }

            // Restore by setting is_active to true
            await classLecturer.update({ is_active: true }, { transaction });

            await transaction.commit();
            return {
                success: true,
                message: 'Lecturer restored successfully'
            };
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - restoreLecturerToClass: ${error.message}`);
        }
    }
}

module.exports = new ClassRepository();