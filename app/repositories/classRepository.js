const { Op } = require('sequelize');
const { Classes, Courses, Semesters, Lecturers, Users, Departments, Enrollment, Students, Majors, sequelize } = require('../models');

class ClassRepository {
    async getAllClasses(options = {}) {
        try {
            const {
                page = 1,
                limit = 20,
                search = null,
                department_id = null,
                semester_id = null,
                lecturer_id = null,
                class_status = null,
                course_id = null
            } = options;

            const offset = (page - 1) * limit;
            const whereConditions = {};

            // Search by class_code or class_name
            if (search) {
                whereConditions[Op.or] = [
                    { class_code: { [Op.iLike]: `%${search}%` } },
                    { class_name: { [Op.iLike]: `%${search}%` } }
                ];
            }

            // Filter by semester
            if (semester_id) {
                whereConditions.semester_id = semester_id;
            }

            // Filter by lecturer
            if (lecturer_id) {
                whereConditions.lecturer_id = lecturer_id;
            }

            // Filter by status
            if (class_status) {
                whereConditions.class_status = class_status;
            }

            // Filter by course
            if (course_id) {
                whereConditions.course_id = course_id;
            }

            const courseInclude = {
                model: Courses,
                as: 'course',
                attributes: [
                    'course_id',
                    'course_code',
                    'course_name',
                    'credits',
                    'theory_hours',
                    'practice_hours',
                    'course_type'
                ]
            };

            // Filter by department if provided (for assistants)
            if (department_id) {
                courseInclude.where = { department_id };
                courseInclude.required = true;
            }

            const { count, rows } = await Classes.findAndCountAll({
                where: whereConditions,
                include: [
                    courseInclude,
                    {
                        model: Semesters,
                        as: 'semester',
                        attributes: [
                            'semester_id',
                            'semester_code',
                            'semester_name',
                            'academic_year',
                            'enrollment_date',
                            'is_active'
                        ]
                    },
                    {
                        model: Lecturers,
                        as: 'lecturer',
                        include: [{
                            model: Users,
                            as: 'user',
                            attributes: [
                                'user_id',
                                'full_name',
                                'email',
                                'phone'
                            ]
                        }],
                        attributes: [
                            'user_id',
                            'lecturer_code',
                            'academic_rank',
                            'degree'
                        ]
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['user_id', 'full_name']
                    }
                ],
                attributes: [
                    'class_id',
                    'class_code',
                    'class_name',
                    'max_capacity',
                    'current_enrollment',
                    'class_type',
                    'class_status',
                    'start_date',
                    'end_date',
                    'syllabus_url',
                    'notes',
                    'created_at',
                    'updated_at'
                ],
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
                            attributes: [
                                'department_id',
                                'department_code',
                                'department_name'
                            ]
                        }],
                        attributes: [
                            'course_id',
                            'course_code',
                            'course_name',
                            'credits',
                            'theory_hours',
                            'practice_hours',
                            'course_type',
                            'description'
                        ]
                    },
                    {
                        model: Semesters,
                        as: 'semester',
                        attributes: [
                            'semester_id',
                            'semester_code',
                            'semester_name',
                            'academic_year',
                            'enrollment_date',
                            'midterm_date',
                            'final_exam_date',
                            'is_active'
                        ]
                    },
                    {
                        model: Lecturers,
                        as: 'lecturer',
                        include: [
                            {
                                model: Users,
                                as: 'user',
                                attributes: [
                                    'user_id',
                                    'full_name',
                                    'email',
                                    'phone',
                                    'avatar_url'
                                ]
                            },
                            {
                                model: Departments,
                                as: 'department',
                                attributes: [
                                    'department_id',
                                    'department_code',
                                    'department_name'
                                ]
                            }
                        ],
                        attributes: [
                            'user_id',
                            'lecturer_code',
                            'academic_rank',
                            'degree',
                            'office_room',
                            'office_hours'
                        ]
                    },
                    {
                        model: Users,
                        as: 'creator',
                        attributes: ['user_id', 'full_name', 'email']
                    }
                ]
            });

            return classData ? classData.toJSON() : null;
        } catch (error) {
            throw new Error(`Repository Error - getClassById: ${error.message}`);
        }
    }

    async getClassesByLecturer(lecturerId, options = {}) {
        try {
            const { semester_id = null, class_status = null } = options;
            const whereConditions = { lecturer_id: lecturerId };

            if (semester_id) {
                whereConditions.semester_id = semester_id;
            }

            if (class_status) {
                whereConditions.class_status = class_status;
            }

            const classes = await Classes.findAll({
                where: whereConditions,
                include: [
                    {
                        model: Courses,
                        as: 'course',
                        attributes: [
                            'course_id',
                            'course_code',
                            'course_name',
                            'credits'
                        ]
                    },
                    {
                        model: Semesters,
                        as: 'semester',
                        attributes: [
                            'semester_id',
                            'semester_code',
                            'semester_name'
                        ]
                    }
                ],
                order: [['created_at', 'DESC']]
            });

            return classes;
        } catch (error) {
            throw new Error(`Repository Error - getClassesByLecturer: ${error.message}`);
        }
    }

    async getClassesByStudent(studentId, options = {}) {
        try {
            const { semester_id = null, enrollment_status = 'enrolled' } = options;
            const enrollmentWhere = { student_id: studentId };

            if (enrollment_status) {
                enrollmentWhere.enrollment_status = enrollment_status;
            }

            const classWhere = {};
            if (semester_id) {
                classWhere.semester_id = semester_id;
            }

            const enrollments = await Enrollment.findAll({
                where: enrollmentWhere,
                include: [
                    {
                        model: Classes,
                        as: 'class',
                        where: classWhere,
                        include: [
                            {
                                model: Courses,
                                as: 'course',
                                attributes: [
                                    'course_id',
                                    'course_code',
                                    'course_name',
                                    'credits'
                                ]
                            },
                            {
                                model: Semesters,
                                as: 'semester',
                                attributes: [
                                    'semester_id',
                                    'semester_code',
                                    'semester_name'
                                ]
                            },
                            {
                                model: Lecturers,
                                as: 'lecturer',
                                include: [{
                                    model: Users,
                                    as: 'user',
                                    attributes: ['full_name']
                                }],
                                attributes: ['lecturer_code']
                            }
                        ]
                    }
                ],
                order: [['created_at', 'DESC']]
            });

            return enrollments.map(e => ({
                ...e.class.toJSON(),
                enrollment_info: {
                    enrollment_id: e.enrollment_id,
                    enrollment_status: e.enrollment_status,
                    enrollment_date: e.enrollment_date,
                    midterm_grade: e.midterm_grade,
                    final_grade: e.final_grade,
                    total_grade: e.total_grade,
                    letter_grade: e.letter_grade
                }
            }));
        } catch (error) {
            throw new Error(`Repository Error - getClassesByStudent: ${error.message}`);
        }
    }

    async createClass(classData, createdBy) {
        const transaction = await sequelize.transaction();
        try {
            // Validate course exists and is active
            const course = await Courses.findOne({
                where: {
                    course_id: classData.course_id,
                    is_active: true
                }
            });

            if (!course) {
                throw new Error('Course not found or inactive');
            }

            // Validate semester exists and is active
            const semester = await Semesters.findOne({
                where: {
                    semester_id: classData.semester_id,
                    is_active: true
                }
            });

            if (!semester) {
                throw new Error('Semester not found or inactive');
            }

            // Validate lecturer exists and is active
            const lecturer = await Lecturers.findOne({
                where: {
                    user_id: classData.lecturer_id,
                    is_active: true
                }
            });

            if (!lecturer) {
                throw new Error('Lecturer not found or inactive');
            }

            // Validate class_code uniqueness
            const existingClass = await Classes.findOne({
                where: { class_code: classData.class_code }
            });

            if (existingClass) {
                throw new Error('Class code already exists');
            }

            // Create class
            const newClass = await Classes.create({
                course_id: classData.course_id,
                semester_id: classData.semester_id,
                lecturer_id: classData.lecturer_id,
                class_code: classData.class_code,
                class_name: classData.class_name || null,
                max_capacity: classData.max_capacity || 50,
                current_enrollment: 0,
                class_type: classData.class_type || 'regular',
                class_status: classData.class_status || 'planning',
                start_date: classData.start_date,
                end_date: classData.end_date,
                syllabus_url: classData.syllabus_url || null,
                notes: classData.notes || null,
                created_by: createdBy
            }, { transaction });

            await transaction.commit();
            return await this.getClassById(newClass.class_id);
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - createClass: ${error.message}`);
        }
    }

    async updateClass(classId, classData) {
        const transaction = await sequelize.transaction();
        try {
            const classRecord = await Classes.findByPk(classId, { transaction });

            if (!classRecord) {
                throw new Error('Class not found');
            }

            // Validate course if changed
            if (classData.course_id && classData.course_id !== classRecord.course_id) {
                const course = await Courses.findOne({
                    where: {
                        course_id: classData.course_id,
                        is_active: true
                    }
                });

                if (!course) {
                    throw new Error('Course not found or inactive');
                }
            }

            // Validate semester if changed
            if (classData.semester_id && classData.semester_id !== classRecord.semester_id) {
                const semester = await Semesters.findOne({
                    where: {
                        semester_id: classData.semester_id,
                        is_active: true
                    }
                });

                if (!semester) {
                    throw new Error('Semester not found or inactive');
                }
            }

            // Validate lecturer if changed
            if (classData.lecturer_id && classData.lecturer_id !== classRecord.lecturer_id) {
                const lecturer = await Lecturers.findOne({
                    where: {
                        user_id: classData.lecturer_id,
                        is_active: true
                    }
                });

                if (!lecturer) {
                    throw new Error('Lecturer not found or inactive');
                }
            }

            // Validate class_code if changed
            if (classData.class_code && classData.class_code !== classRecord.class_code) {
                const existingClass = await Classes.findOne({
                    where: {
                        class_code: classData.class_code,
                        class_id: { [Op.ne]: classId }
                    }
                });

                if (existingClass) {
                    throw new Error('Class code already exists');
                }
            }

            // Validate capacity changes
            if (classData.max_capacity !== undefined) {
                if (classData.max_capacity < classRecord.current_enrollment) {
                    throw new Error('Cannot reduce capacity below current enrollment');
                }
            }

            // Update fields
            const allowedFields = [
                'course_id', 'semester_id', 'lecturer_id', 'class_code',
                'class_name', 'max_capacity', 'class_type', 'class_status',
                'start_date', 'end_date', 'syllabus_url', 'notes'
            ];

            const updateData = {};
            allowedFields.forEach(field => {
                if (classData[field] !== undefined) {
                    updateData[field] = classData[field];
                }
            });

            await classRecord.update(updateData, { transaction });
            await transaction.commit();

            return await this.getClassById(classId);
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - updateClass: ${error.message}`);
        }
    }

    async deleteClass(classId) {
        const transaction = await sequelize.transaction();
        try {
            const classRecord = await Classes.findByPk(classId, { transaction });

            if (!classRecord) {
                throw new Error('Class not found');
            }

            // Check if class has enrollments
            const enrollmentCount = await Enrollment.count({
                where: {
                    class_id: classId,
                    enrollment_status: { [Op.in]: ['enrolled', 'completed'] }
                }
            });

            if (enrollmentCount > 0) {
                throw new Error('Cannot delete class with active enrollments');
            }

            // Check class status
            if (classRecord.class_status === 'in_progress') {
                throw new Error('Cannot delete class that is in progress');
            }

            if (classRecord.class_status === 'completed') {
                throw new Error('Cannot delete completed class');
            }

            // Update status to cancelled instead of hard delete
            await classRecord.update({
                class_status: 'cancelled'
            }, { transaction });

            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - deleteClass: ${error.message}`);
        }
    }

    async addStudentToClass(classId, studentId, enrollmentData = {}) {
        const transaction = await sequelize.transaction();
        try {
            // Validate class
            const classRecord = await Classes.findByPk(classId, {
                include: [{
                    model: Courses,
                    as: 'course',
                    include: [{
                        model: Departments,
                        as: 'department'
                    }]
                }],
                transaction
            });

            if (!classRecord) {
                throw new Error('Class not found');
            }

            // Check class status
            if (classRecord.class_status !== 'open') {
                throw new Error('Class is not open for enrollment');
            }

            // Check capacity
            if (classRecord.current_enrollment >= classRecord.max_capacity) {
                throw new Error('Class is full');
            }

            // Validate student
            const student = await Students.findOne({
                where: { user_id: studentId },
                include: [{
                    model: Majors,
                    as: 'major',
                    where: { department_id: classRecord.course.department.department_id }
                }],
                transaction
            });

            if (!student) {
                throw new Error('Student not found or does not belong to the same department');
            }

            // Check if already enrolled
            const existingEnrollment = await Enrollment.findOne({
                where: {
                    student_id: studentId,
                    class_id: classId,
                    enrollment_status: { [Op.notIn]: ['dropped', 'withdrawn'] }
                },
                transaction
            });

            if (existingEnrollment) {
                throw new Error('Student is already enrolled in this class');
            }

            // Create enrollment
            const enrollment = await Enrollment.create({
                student_id: studentId,
                class_id: classId,
                enrollment_status: 'enrolled',
                enrollment_type: enrollmentData.enrollment_type || 'regular',
                enrollment_date: new Date()
            }, { transaction });

            // Update class enrollment count
            await classRecord.increment('current_enrollment', { transaction });

            await transaction.commit();
            return enrollment;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - addStudentToClass: ${error.message}`);
        }
    }

    async removeStudentFromClass(classId, studentId) {
        const transaction = await sequelize.transaction();
        try {
            const enrollment = await Enrollment.findOne({
                where: {
                    student_id: studentId,
                    class_id: classId,
                    enrollment_status: 'enrolled'
                },
                transaction
            });

            if (!enrollment) {
                throw new Error('Enrollment not found or already dropped');
            }

            // Update enrollment status
            await enrollment.update({
                enrollment_status: 'dropped',
                drop_date: new Date()
            }, { transaction });

            // Decrease class enrollment count
            const classRecord = await Classes.findByPk(classId, { transaction });
            await classRecord.decrement('current_enrollment', { transaction });

            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`Repository Error - removeStudentFromClass: ${error.message}`);
        }
    }

    async getStudentsInClass(classId, options = {}) {
        try {
            const { enrollment_status = 'enrolled' } = options;

            const enrollments = await Enrollment.findAll({
                where: {
                    class_id: classId,
                    enrollment_status: enrollment_status || { [Op.ne]: 'dropped' }
                },
                include: [
                    {
                        model: Students,
                        as: 'student',
                        include: [
                            {
                                model: Users,
                                as: 'user',
                                attributes: [
                                    'user_id',
                                    'full_name',
                                    'email',
                                    'phone',
                                    'avatar_url'
                                ]
                            },
                            {
                                model: Majors,
                                as: 'major',
                                attributes: [
                                    'major_id',
                                    'major_code',
                                    'major_name'
                                ]
                            }
                        ],
                        attributes: [
                            'user_id',
                            'student_code',
                            'admission_year',
                            'student_status'
                        ]
                    }
                ],
                order: [['enrollment_date', 'ASC']]
            });

            return enrollments.map(e => ({
                enrollment_id: e.enrollment_id,
                enrollment_status: e.enrollment_status,
                enrollment_date: e.enrollment_date,
                midterm_grade: e.midterm_grade,
                final_grade: e.final_grade,
                total_grade: e.total_grade,
                letter_grade: e.letter_grade,
                attendance_rate: e.attendance_rate,
                ...e.student.toJSON()
            }));
        } catch (error) {
            throw new Error(`Repository Error - getStudentsInClass: ${error.message}`);
        }
    }
}
module.exports = new ClassRepository();