const { Op } = require('sequelize');
const { Enrollment, Classes, Courses, Semesters, Lecturers, Users, Students, Departments, Majors, ClassLecturers, GradeComponents, sequelize } = require('../models');

class EnrollmentRepository {
    // Get enrollments with PRIMARY lecturer
    async getEnrollmentsByStudent(studentId, semesterId = null) {
        try {
            const whereCondition = {
                student_id: studentId
            };
            
            const includeOptions = [
                {
                    model: Classes,
                    as: 'class',
                    attributes: [
                        'class_id',
                        'class_code',
                        'class_name',
                        'max_capacity',
                        'current_enrollment'
                    ],
                    where: semesterId ? { semester_id: semesterId } : undefined,
                    include: [
                        {
                            model: Courses,
                            as: 'course',
                            attributes: [
                                'course_id',
                                'course_code',
                                'course_name',
                                'credits',
                                'course_type',
                                'theory_hours',
                                'practice_hours'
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
                        },
                        {
                            model: Semesters,
                            as: 'semester',
                            attributes: [
                                'semester_id',
                                'semester_code',
                                'semester_name',
                                'academic_year',
                                'enrollment_date'
                            ]
                        },
                        {
                            model: ClassLecturers,
                            as: 'class_lecturer',
                            where: { 
                                is_primary: true,
                                is_active: true 
                            },
                            required: false,
                            attributes: ['class_lecturer_id', 'is_primary'],
                            include: [{
                                model: Lecturers,
                                as: 'lecturer',
                                attributes: [
                                    'user_id',
                                    'lecturer_code',
                                    'academic_rank',
                                    'degree'
                                ],
                                include: [{
                                    model: Users,
                                    as: 'user',
                                    attributes: [
                                        'user_id',
                                        'first_name',
                                        'last_name',
                                        'email'
                                    ],
                                    where: {
                                        is_deleted: false
                                    }
                                }]
                            }]
                        }
                    ]
                }
            ];
            
            const enrollments = await Enrollment.findAll({
                where: whereCondition,
                include: includeOptions,
                attributes: [
                    'enrollment_id',
                    'student_id',
                    'class_id',
                    'enrollment_status',
                    'enrollment_type',
                    'enrollment_date',
                    'drop_date',
                    'completion_date',
                    'midterm_grade',
                    'final_grade',
                    'total_grade',
                    'letter_grade',
                    'gpa_value',
                    'is_passed',
                    'total_sessions',
                    'attended_sessions',
                    'attendance_rate',
                    'notes',
                    'created_at',
                    'updated_at'
                ],
                order: [
                    [{ model: Classes, as: 'class' }, { model: Semesters, as: 'semester' }, 'enrollment_date', 'DESC'],
                    [{ model: Classes, as: 'class' }, { model: Courses, as: 'course' }, 'course_id', 'ASC']
                ]
            });
            
            return enrollments;
        } catch (error) {
            throw new Error(`Repository Error - getEnrollmentsByStudent: ${error.message}`);
        }
    }
    
    async findOne(whereCondition) {
        try {
            return await Enrollment.findOne({ where: whereCondition });
        } catch (error) {
            throw new Error(`Repository Error - findOne: ${error.message}`);
        }
    }

    async update(id, updateData) {
        try {
            const enrollment = await Enrollment.findByPk(id);
            if (!enrollment) return null;
            return await enrollment.update(updateData);
        } catch (error) {
            throw new Error(`Repository Error - update: ${error.message}`);
        }
    }

    // Get all classes with student count + PRIMARY lecturer
    async getAllClassesWithStudentCount(departmentId = null, options = {}) {
        try {
            const { search = null, page = 1, limit = 0 } = options;
            const whereCourse = {};
            if (departmentId) whereCourse.department_id = departmentId;

            const countLiteral = sequelize.literal('(SELECT COUNT(*) FROM Enrollment AS e WHERE e.class_id = Classes.class_id AND e.enrollment_status = \'enrolled\')');

            const attributes = {
                include: [ [ countLiteral, 'student_count' ] ]
            };

            const include = [
                {
                    model: Courses,
                    as: 'course',
                    attributes: ['course_code', 'course_name'],
                    where: Object.keys(whereCourse).length ? whereCourse : undefined,
                    required: !!departmentId
                },
                {
                    model: ClassLecturers,
                    as: 'class_lecturer',
                    where: { is_primary: true, is_active: true },
                    required: false,
                    include: [{
                        model: Lecturers,
                        as: 'lecturer',
                        include: [{ model: Users, as: 'user', attributes: ['first_name', 'last_name'] }]
                    }]
                }
            ];

            if (!limit || Number(limit) <= 0) {
                return await Classes.findAll({
                    attributes,
                    include,
                    where: search ? {
                        [Op.or]: [
                            { class_code: { [Op.like]: `%${search}%` } },
                            { class_name: { [Op.like]: `%${search}%` } }
                        ]
                    } : undefined,
                    order: [['created_at', 'DESC']],
                    distinct: true
                });
            }

            const offset = (page - 1) * limit;
            const { count, rows } = await Classes.findAndCountAll({
                attributes,
                include,
                where: search ? {
                    [Op.or]: [
                        { class_code: { [Op.like]: `%${search}%` } },
                        { class_name: { [Op.like]: `%${search}%` } }
                    ]
                } : undefined,
                limit,
                offset,
                order: [['created_at', 'DESC']],
                distinct: true
            });

            return {
                total: count,
                total_pages: Math.ceil(count / limit),
                current_page: Number(page),
                data: rows
            };
        } catch (error) {
            throw new Error(`Repository Error - getAllClassesWithStudentCount: ${error.message}`);
        }
    }

    // Get all students in class with grade
    async getEnrollmentsByClassId(classId, transaction = null) {
        try {
            const options = {
                where: { class_id: classId },
                attributes: [
                    'enrollment_id', 'student_id', 'class_id', 'notes',
                    'attendance_rate', 'mini_test_grade', 'assignment_grade',
                    'lab_work_grade', 'midterm_grade', 'final_grade',
                    'total_grade', 'letter_grade', 'gpa_value'
                ],
                include: [
                    {
                        model: Students,
                        as: 'student',
                        attributes: ['user_id', 'student_code'],
                        include: [
                            { model: Users, as: 'user', attributes: ['full_name', 'first_name', 'last_name', 'avatar_url', 'date_of_birth'] },
                            { model: Majors, as: 'major', attributes: ['major_name'] }
                        ]
                    },
                    {
                        model: Classes,
                        as: 'class',
                        attributes: ['class_name']
                    }
                ],
                order: [[{ model: Students, as: 'student' }, 'student_code', 'ASC']]
            };

            if (transaction) options.transaction = transaction;

            return await Enrollment.findAll(options);
        } catch (error) {
            throw new Error(`Repository Error - getEnrollmentsByClassId: ${error.message}`);
        }
    }

    // Get 1 enrollment
    async getEnrollmentById(enrollmentId, transaction = null) {
        const options = { where: { enrollment_id: enrollmentId } };
        if (transaction) options.transaction = transaction;
        return await Enrollment.findOne(options);
    }

    // Get enrollment with student and class
    async getEnrollmentByStudentAndClass(classId, studentId, transaction = null) {
        const options = {
            where: { class_id: classId, student_id: studentId }
        };
        if (transaction) options.transaction = transaction;
        return await Enrollment.findOne(options);
    }

    // Update grade enrollment
    async updateEnrollment(enrollmentId, updateData, transaction = null) {
        const options = { where: { enrollment_id: enrollmentId } };
        if (transaction) options.transaction = transaction;
        return await Enrollment.update(updateData, options);
    }

    // Get weight of class
    async getGradeComponentsByClass(classId, transaction = null) {
        const options = { where: { class_id: classId, is_active: 1 } };
        if (transaction) options.transaction = transaction;
        return await GradeComponents.findAll(options);
    }

    // Update weight for class
    async updateGradeComponent(componentId, classId, data, transaction) {
        return await GradeComponents.update(
            data,
            {
                where: { component_id: componentId, class_id: classId },
                transaction
            }
        );
    }

    // Get class by department with search and pagination
    async getClassesByDepartmentId(departmentId, options = {}) {
        const { search = null, page = 1, limit = 10 } = options;
        const offset = (page - 1) * limit;

        // Build where for Courses
        const courseWhere = { department_id: departmentId };
        if (search) {
            courseWhere[Op.or] = [
                { course_code: { [Op.like]: `%${search}%` } },
                { course_name: { [Op.like]: `%${search}%` } }
            ];
        }

        const { count, rows } = await Classes.findAndCountAll({
            attributes: {
                include: [
                    'class_id', 'class_name', 'class_code', 'max_capacity', 'current_enrollment', 'semester_id',
                    [sequelize.literal(`(
                        SELECT COUNT(*) FROM Enrollment AS e
                        WHERE e.class_id = Classes.class_id AND e.enrollment_status = 'enrolled'
                    )`), 'student_count']
                ]
            },
            include: [
                {
                    model: Courses,
                    as: 'course',
                    required: true,
                    where: courseWhere,
                    attributes: ['course_name', 'course_code']
                },
                {
                    model: ClassLecturers,
                    as: 'class_lecturer',
                    where: { is_primary: true, is_active: true },
                    required: false,
                    include: [{
                        model: Lecturers,
                        as: 'lecturer',
                        include: [{
                            model: Users,
                            as: 'user',
                            attributes: ['first_name', 'last_name']
                        }]
                    }]
                }
            ],
            limit,
            offset,
            distinct: true
        });

        return {
            total: count,
            total_pages: Math.ceil(count / limit),
            current_page: page,
            data: rows
        };
    }
}

module.exports = new EnrollmentRepository();