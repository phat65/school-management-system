const ClassRepository = require('../repositories/classRepository');

class ClassService {
    constructor() {
        this.repository = ClassRepository;
    }

    async getAllClasses(options = {}) {
        try {
            const result = await this.repository.getAllClasses(options);

            if (!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                };
            }

            result.data = result.data.map(classData => this.formatClassData(classData));
            return result;
        } catch (error) {
            throw new Error(`Service Error - getAllClasses: ${error.message}`);
        }
    }

     async getClassesByDepartment(departmentId, options = {}) {
        try {
            const result = await this.repository.getAllClasses({
                ...options,
                department_id: departmentId
            });

            if (!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                };
            }

            result.data = result.data.map(classData => this.formatClassData(classData));
            return result;
        } catch (error) {
            throw new Error(`Service Error - getClassesByDepartment: ${error.message}`);
        }
    }

    async getClassesByLecturer(lecturerId, options = {}) {
        try {
            const classes = await this.repository.getClassesByLecturer(lecturerId, options);

            return {
                success: true,
                total: classes.length,
                data: classes.map(classData => this.formatClassData(classData))
            };
        } catch (error) {
            throw new Error(`Service Error - getClassesByLecturer: ${error.message}`);
        }
    }

    async getClassesByStudent(studentId, options = {}) {
        try {
            const classes = await this.repository.getClassesByStudent(studentId, options);

            return {
                success: true,
                total: classes.length,
                data: classes.map(classData => this.formatClassData(classData))
            };
        } catch (error) {
            throw new Error(`Service Error - getClassesByStudent: ${error.message}`);
        }
    }

    async getClassById(classId, departmentId = null) {
        try {
            const classData = await this.repository.getClassById(classId);

            if (!classData) {
                throw new Error('Class not found');
            }

            // Verify department access if needed
            if (departmentId && classData.course.department.department_id !== departmentId) {
                throw new Error('Access denied. Class does not belong to your department');
            }

            return {
                success: true,
                data: this.formatClassData(classData)
            };
        } catch (error) {
            throw new Error(`Service Error - getClassById: ${error.message}`);
        }
    }

    async createClass(classData, createdBy, departmentId) {
        try {
            // Validate required fields
            this.validateClassData(classData);

            // Verify that the course belongs to the assistant's department
            const { Courses, Departments } = require('../models');
            const course = await Courses.findOne({
                where: { course_id: classData.course_id },
                include: [{
                    model: Departments,
                    as: 'department',
                    where: { department_id: departmentId }
                }]
            });

            if (!course) {
                throw new Error('Course not found or does not belong to your department');
            }

            const newClass = await this.repository.createClass(classData, createdBy);

            return {
                success: true,
                message: 'Class created successfully',
                data: this.formatClassData(newClass)
            };
        } catch (error) {
            throw new Error(`Service Error - createClass: ${error.message}`);
        }
    }

     async updateClass(classId, classData, departmentId) {
        try {
            // Verify class belongs to department
            const existingClass = await this.repository.getClassById(classId);
            
            if (!existingClass) {
                throw new Error('Class not found');
            }

            if (existingClass.course.department.department_id !== departmentId) {
                throw new Error('Access denied. Class does not belong to your department');
            }

            // If course is being changed, verify new course belongs to department
            if (classData.course_id && classData.course_id !== existingClass.course_id) {
                const { Courses, Departments } = require('../models');
                const course = await Courses.findOne({
                    where: { course_id: classData.course_id },
                    include: [{
                        model: Departments,
                        as: 'department',
                        where: { department_id: departmentId }
                    }]
                });

                if (!course) {
                    throw new Error('Course not found or does not belong to your department');
                }
            }

            const updatedClass = await this.repository.updateClass(classId, classData);

            return {
                success: true,
                message: 'Class updated successfully',
                data: this.formatClassData(updatedClass)
            };
        } catch (error) {
            throw new Error(`Service Error - updateClass: ${error.message}`);
        }
    }

    async deleteClass(classId, departmentId) {
        try {
            // Verify class belongs to department
            const existingClass = await this.repository.getClassById(classId);
            
            if (!existingClass) {
                throw new Error('Class not found');
            }

            if (existingClass.course.department.department_id !== departmentId) {
                throw new Error('Access denied. Class does not belong to your department');
            }

            await this.repository.deleteClass(classId);

            return {
                success: true,
                message: 'Class deleted successfully (status changed to cancelled)'
            };
        } catch (error) {
            throw new Error(`Service Error - deleteClass: ${error.message}`);
        }
    }

    async addStudentToClass(classId, studentId, enrollmentData, departmentId) {
        try {
            // Verify class belongs to department
            const classData = await this.repository.getClassById(classId);
            
            if (!classData) {
                throw new Error('Class not found');
            }

            if (classData.course.department.department_id !== departmentId) {
                throw new Error('Access denied. Class does not belong to your department');
            }

            const enrollment = await this.repository.addStudentToClass(
                classId,
                studentId,
                enrollmentData
            );

            return {
                success: true,
                message: 'Student added to class successfully',
                data: {
                    enrollment_id: enrollment.enrollment_id,
                    student_id: enrollment.student_id,
                    class_id: enrollment.class_id,
                    enrollment_status: enrollment.enrollment_status,
                    enrollment_date: enrollment.enrollment_date
                }
            };
        } catch (error) {
            throw new Error(`Service Error - addStudentToClass: ${error.message}`);
        }
    }

    async removeStudentFromClass(classId, studentId, departmentId) {
        try {
            // Verify class belongs to department
            const classData = await this.repository.getClassById(classId);
            
            if (!classData) {
                throw new Error('Class not found');
            }

            if (classData.course.department.department_id !== departmentId) {
                throw new Error('Access denied. Class does not belong to your department');
            }

            await this.repository.removeStudentFromClass(classId, studentId);

            return {
                success: true,
                message: 'Student removed from class successfully'
            };
        } catch (error) {
            throw new Error(`Service Error - removeStudentFromClass: ${error.message}`);
        }
    }

    async getStudentsInClass(classId, departmentId = null, lecturerId = null) {
        try {
            // Verify access
            const classData = await this.repository.getClassById(classId);
            
            if (!classData) {
                throw new Error('Class not found');
            }

            // Check department access (for assistant)
            if (departmentId && classData.course.department.department_id !== departmentId) {
                throw new Error('Access denied. Class does not belong to your department');
            }

            // Check lecturer access (for lecturer)
            if (lecturerId && classData.lecturer.user_id !== lecturerId) {
                throw new Error('Access denied. You are not the lecturer of this class');
            }

            const students = await this.repository.getStudentsInClass(classId);

            return {
                success: true,
                class_info: {
                    class_id: classData.class_id,
                    class_code: classData.class_code,
                    class_name: classData.class_name,
                    course_name: classData.course.course_name,
                    max_capacity: classData.max_capacity,
                    current_enrollment: classData.current_enrollment
                },
                total: students.length,
                data: students
            };
        } catch (error) {
            throw new Error(`Service Error - getStudentsInClass: ${error.message}`);
        }
    }

    //Helpers
    validateClassData(classData) {
        if (!classData.course_id) {
            throw new Error('course_id is required');
        }
        if (!classData.semester_id) {
            throw new Error('semester_id is required');
        }
        if (!classData.lecturer_id) {
            throw new Error('lecturer_id is required');
        }
        if (!classData.class_code) {
            throw new Error('class_code is required');
        }
        if (!classData.start_date) {
            throw new Error('start_date is required');
        }
        if (!classData.end_date) {
            throw new Error('end_date is required');
        }

        // Validate dates
        const startDate = new Date(classData.start_date);
        const endDate = new Date(classData.end_date);

        if (startDate >= endDate) {
            throw new Error('end_date must be after start_date');
        }

        // Validate capacity
        if (classData.max_capacity && classData.max_capacity < 1) {
            throw new Error('max_capacity must be at least 1');
        }
    }

    formatClassData(classData) {
        // Handle both plain objects and Sequelize instances
        const data = classData.toJSON ? classData.toJSON() : classData;

        return {
            class_id: data.class_id,
            class_code: data.class_code,
            class_name: data.class_name,
            
            // Course info
            course: {
                course_id: data.course?.course_id,
                course_code: data.course?.course_code,
                course_name: data.course?.course_name,
                credits: data.course?.credits,
                theory_hours: data.course?.theory_hours,
                practice_hours: data.course?.practice_hours,
                course_type: data.course?.course_type,
                department: {
                    department_id: data.course?.department?.department_id,
                    department_code: data.course?.department?.department_code,
                    department_name: data.course?.department?.department_name
                }
            },

            // Semester info
            semester: {
                semester_id: data.semester?.semester_id,
                semester_code: data.semester?.semester_code,
                semester_name: data.semester?.semester_name,
                academic_year: data.semester?.academic_year,
                is_active: data.semester?.is_active
            },

            // Lecturer info
            lecturer: {
                user_id: data.lecturer?.user_id,
                lecturer_code: data.lecturer?.lecturer_code,
                full_name: data.lecturer?.user?.full_name,
                email: data.lecturer?.user?.email,
                phone: data.lecturer?.user?.phone,
                academic_rank: data.lecturer?.academic_rank,
                degree: data.lecturer?.degree,
                office_room: data.lecturer?.office_room
            },

            // Class details
            max_capacity: data.max_capacity,
            current_enrollment: data.current_enrollment,
            available_slots: data.max_capacity - data.current_enrollment,
            class_type: data.class_type,
            class_status: data.class_status,
            start_date: data.start_date,
            end_date: data.end_date,
            syllabus_url: data.syllabus_url,
            notes: data.notes,

            // Metadata
            created_by: {
                user_id: data.creator?.user_id,
                full_name: data.creator?.full_name
            },
            created_at: data.created_at,
            updated_at: data.updated_at,

            // Enrollment info (if available from student view)
            enrollment_info: data.enrollment_info || null
        };
    }
}
module.exports = new ClassService();