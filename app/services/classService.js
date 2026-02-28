const ClassRepository = require('../repositories/classRepository');

class ClassService {
    constructor() {
        this.repository = ClassRepository;
    }
    
    async getAllClasses(options = {}, userDepartmentId = null) {
        try {
            if (userDepartmentId && !options.department_id) {
                options.department_id = userDepartmentId;
            }

            const result = await this.repository.getAllClasses(options);

            if (!result.data || result.data.length === 0) {
                return {
                    ...result,
                    data: []
                };
            }

            // Update each class with actual enrollment count from database
            const classesWithActualCounts = await Promise.all(
                result.data.map(async (classData) => {
                    const actualCount = await this.repository.getActualEnrollmentCount(classData.class_id);
                    classData.current_enrollment = actualCount;
                    return classData;
                })
            );

            result.data = classesWithActualCounts.map(classData => this.formatClassData(classData));
            return result;
        } catch (error) {
            throw new Error(`Service Error - getAllClasses: ${error.message}`);
        }
    }

    async getClassById(classId) {
        try {
            const classData = await this.repository.getClassById(classId);

            if (!classData) {
                throw new Error('Class not found');
            }

            // Get actual enrollment count from database to ensure accuracy
            const actualEnrollmentCount = await this.repository.getActualEnrollmentCount(classId);
            classData.current_enrollment = actualEnrollmentCount;

            return {
                success: true,
                data: this.formatClassData(classData)
            };
        } catch (error) {
            throw new Error(`Service Error - getClassById: ${error.message}`);
        }
    }

    async createClass(classData, creatorId, creatorDepartmentId = null) {
        try {
            this.validateClassData(classData);

            const newClass = await this.repository.createClass(
                classData,
                creatorId,
                creatorDepartmentId
            );

            // Auto-create default grade components for the new class
            try {
                await this.createDefaultGradeComponents(newClass.class_id);
            } catch (gcError) {
                console.warn('Warning: Failed to create default grade components:', gcError.message);
                // Continue anyway - class is created successfully
            }

            return {
                success: true,
                message: 'Class created successfully',
                data: this.formatClassData(newClass)
            };
        } catch (error) {
            throw new Error(`Service Error - createClass: ${error.message}`);
        }
    }

    async updateClass(classId, classData, updaterDepartmentId = null, updaterId = null) {
        try {
            // Skip validation if only updating lecturers
            const isLecturerOnlyUpdate = classData.lecturers && Object.keys(classData).length === 1;
            
            if (!isLecturerOnlyUpdate) {
                this.validateClassData(classData);
            }

            const updatedClass = await this.repository.updateClass(
                classId,
                classData,
                updaterDepartmentId,
                updaterId
            );

            return {
                success: true,
                message: 'Class updated successfully',
                data: this.formatClassData(updatedClass)
            };
        } catch (error) {
            throw new Error(`Service Error - updateClass: ${error.message}`);
        }
    }

    async deleteClass(classId, deleterDepartmentId = null) {
        try {
            const result = await this.repository.deleteClass(classId, deleterDepartmentId);
            
            if (result.success) {
                return {
                    success: true,
                    message: 'Class cancelled successfully',
                    data: result.data
                };
            }
            
            return {
                success: false,
                message: result.message || 'Failed to cancel class'
            };
        } catch (error) {
            console.error('Service Error - deleteClass:', error);
            throw new Error(`Service Error: ${error.message}`);
        }
    }

    async restoreClass(classId, deleterDepartmentId = null, userId = null) {
        try {
            const result = await this.repository.restoreClass(classId, deleterDepartmentId);
            
            if (result.success) {
                return {
                    success: true,
                    message: 'Class restored successfully',
                    data: result.data
                };
            }
            
            return {
                success: false,
                message: result.message || 'Failed to restore class'
            };
        } catch (error) {
            console.error('Service Error - restoreClass:', error);
            throw new Error(`Service Error: ${error.message}`);
        }
    }

    async getClassesByLecturer(lecturerId, options = {}) {
        try {
            const classLecturers = await this.repository.getClassesByLecturer(lecturerId, options);
            const classes = classLecturers.map(cl => cl.class).filter(Boolean);
            return { success: true, data: classes.map(c => this.formatClassData(c)) };
        } catch (error) {
            throw new Error(`Service Error - getClassesByLecturer: ${error.message}`);
        }
    }

    async getClassesByDepartment(departmentId, options = {}) {
        try {
            const classes = await this.repository.getClassesByDepartment(departmentId, options);
            
            return {
                success: true,
                data: classes.map(c => this.formatClassData(c))
            };
        } catch (error) {
            throw new Error(`Service Error - getClassesByDepartment: ${error.message}`);
        }
    }

    async getClassesByStudent(studentId, options = {}) {
        try {
            if (!studentId) {
                throw new Error('Student ID is required');
            }

            const enrollments = await this.repository.getClassesByStudent(studentId, options);

            if (!enrollments || enrollments.length === 0) {
                return {
                    success: true,
                    message: 'No classes found for this student',
                    data: []
                };
            }

            // Format the data
            const classes = enrollments.map(enrollment => {
                const classData = enrollment.class;
                return {
                    ...this.formatClassData(classData),
                    enrollment: {
                        enrollment_id: enrollment.enrollment_id,
                        enrollment_status: enrollment.enrollment_status,
                        enrollment_type: enrollment.enrollment_type,
                        total_grade: enrollment.total_grade,
                        letter_grade: enrollment.letter_grade,
                        attendance_rate: enrollment.attendance_rate
                    }
                };
            });

            return {
                success: true,
                message: `Retrieved ${classes.length} classes`,
                data: classes,
                count: classes.length
            };
        } catch (error) {
            throw new Error(`Service Error - getClassesByStudent: ${error.message}`);
        }
    }

    // --- ENROLLMENT MANAGEMENT ---

    async addStudentsToClass(classId, studentIds, enrollmentType = 'regular') {
        try {
            if (!classId) {
                throw new Error('classId is required');
            }
            
            if (!studentIds || !Array.isArray(studentIds) || studentIds.length === 0) {
                throw new Error('student_ids array is required and must not be empty');
            }

            const validTypes = ['regular', 'retake', 'improve'];
            if (!validTypes.includes(enrollmentType)) {
                throw new Error('Invalid enrollment_type. Must be: regular, retake, or improve');
            }

            const results = await this.repository.addStudentsToClass(
                classId,
                studentIds,
                enrollmentType
            );

            const successCount = results.success.length;
            const failCount = results.failed.length;
            
            let message = '';
            if (successCount > 0) {
                message = `Successfully enrolled ${successCount} student(s)`;
            }
            if (failCount > 0) {
                message += (message ? '. ' : '') + `${failCount} student(s) failed`;
            }
            if (!message) {
                message = 'No students were enrolled';
            }

            return {
                success: successCount > 0,
                message: message,
                data: results
            };
            
        } catch (error) {
            console.error('Service Error - addStudentsToClass:', error);
            throw new Error(`Service Error - addStudentsToClass: ${error.message}`);
        }
    }

    async getClassStudents(classId, departmentId = null, options = {}) {
        try {
            if (!classId) {
                throw new Error('classId is required');
            }

            const result = await this.repository.getClassStudents(classId, departmentId, options);

            return {
                success: true,
                ...result,
                data: result.data.map(e => this.formatEnrollmentData(e))
            };
            
        } catch (error) {
            console.error('Service Error - getClassStudents:', error);
            throw new Error(`Service Error - getClassStudents: ${error.message}`);
        }
    }

    async removeStudentFromClass(classId, studentId) {
        try {
            if (!classId) {
                throw new Error('classId is required');
            }
            
            if (!studentId) {
                throw new Error('studentId is required');
            }

            await this.repository.removeStudentFromClass(classId, studentId);

            return {
                success: true,
                message: 'Student removed from class successfully'
            };
            
        } catch (error) {
            console.error('Service Error - removeStudentFromClass:', error);
            throw new Error(`Service Error - removeStudentFromClass: ${error.message}`);
        }
    }

    async updateEnrollmentType(classId, studentId, payload = {}) {
        try {
            if (!classId) {
                throw new Error('classId is required');
            }

            if (!studentId) {
                throw new Error('studentId is required');
            }

            if (payload.hasOwnProperty('enrollment_type')) {
                const validTypes = ['regular', 'retake', 'improve'];
                if (!validTypes.includes(payload.enrollment_type)) {
                    throw new Error('Invalid enrollment_type. Must be: regular, retake, or improve');
                }
            }

            if (payload.hasOwnProperty('enrollment_status')) {
                const validStatuses = ['enrolled', 'dropped', 'completed'];
                if (!validStatuses.includes(payload.enrollment_status)) {
                    throw new Error('Invalid enrollment_status. Must be: enrolled, dropped, or completed');
                }
            }

            await this.repository.updateEnrollmentType(classId, studentId, payload);

            return {
                success: true,
                message: 'Enrollment updated successfully'
            };

        } catch (error) {
            console.error('Service Error - updateEnrollmentType:', error);
            throw new Error(`Service Error - updateEnrollmentType: ${error.message}`);
        }
    }

    async getAvailableStudents(departmentId = null, options = {}) {
        try {
            const students = await this.repository.getAvailableStudents(departmentId, options);

            return {
                success: true,
                total: students.length,
                data: students.map(s => this.formatStudentData(s))
            };
            
        } catch (error) {
            console.error('Service Error - getAvailableStudents:', error);
            throw new Error(`Service Error - getAvailableStudents: ${error.message}`);
        }
    }

    // --- VALIDATION & FORMATTING ---
    validateClassData(classData) {
        if (!classData.class_code) {
            throw new Error('class_code is required');
        }
        if (!classData.course_id) {
            throw new Error('course_id is required');
        }
        if (!classData.semester_id) {
            throw new Error('semester_id is required');
        }   
        if (!classData.start_date) {
            throw new Error('start_date is required');
        }
        if (!classData.end_date) {
            throw new Error('end_date is required');
        }

        const startDate = new Date(classData.start_date);
        const endDate = new Date(classData.end_date);
        
        if (endDate <= startDate) {
            throw new Error('end_date must be after start_date');
        }

        if (classData.class_type) {
            const validTypes = ['regular', 'online', 'hybrid'];
            if (!validTypes.includes(classData.class_type)) {
                throw new Error('class_type must be: regular, online, or hybrid');
            }
        }

        if (classData.class_status) {
            const validStatuses = ['planning', 'open', 'in_progress', 'completed', 'cancelled'];
            if (!validStatuses.includes(classData.class_status)) {
                throw new Error('Invalid class_status');
            }
        }

        if (classData.max_capacity && classData.max_capacity < 1) {
            throw new Error('max_capacity must be at least 1');
        }
    }

    formatEnrollmentData(enrollmentData) {
        const student = enrollmentData.student || {};
        const user = student.user || {};
        const major = student.major || {};
        const department = major.department || {};
        
        return {
            enrollment_id: enrollmentData.enrollment_id,
            student_id: enrollmentData.student_id,
            
            student: {
                user_id: user.user_id || enrollmentData.student_id,
                username: user.username || '',
                student_code: student.student_code || '',
                name: user.full_name || `${user.last_name || ''} ${user.first_name || ''}`.trim(),
                first_name: user.first_name || '',
                last_name: user.last_name || '',
                full_name: user.full_name || `${user.last_name || ''} ${user.first_name || ''}`.trim(),
                
                email: user.email || '',
                phone: user.phone || '',
                admission_year: student.admission_year || null,
                
                major: {
                    major_id: major.major_id || null,
                    major_code: major.major_code || '',
                    major_name: major.major_name || '',
                    department: {
                        department_id: department.department_id || null,
                        department_code: department.department_code || '',
                        department_name: department.department_name || ''
                    }
                }
            },
            
            enrollment_status: enrollmentData.enrollment_status || 'enrolled',
            enrollment_type: enrollmentData.enrollment_type || 'regular',
            created_at: enrollmentData.created_at || null,
            
            attendance_rate: enrollmentData.attendance_rate || 0,
            attendance_grade: enrollmentData.attendance_grade || null,
            
            grades: {
                mini: enrollmentData.mini_test_grade || enrollmentData.grades?.mini || null,
                assignment: enrollmentData.assignment_grade || enrollmentData.grades?.assignment || null,
                lab: enrollmentData.lab_work_grade || enrollmentData.grades?.lab || null,
                midterm: enrollmentData.midterm_grade || enrollmentData.grades?.midterm || null,
                final: enrollmentData.final_grade || enrollmentData.grades?.final || null,
                total: enrollmentData.total_grade || enrollmentData.grades?.total || null,
                letter: enrollmentData.letter_grade || enrollmentData.grades?.letter || null,
                gpa: enrollmentData.gpa_value || enrollmentData.grades?.gpa || null
            },
            
            notes: enrollmentData.notes || ''
        };
    }

    formatStudentData(studentData) {
        const studentProfile = studentData.student || {};
        const major = studentProfile.major || {};
        const department = major.department || {};
        
        return {
            user_id: studentData.user_id,
            username: studentData.username || '',
            
            name: studentData.full_name || `${studentData.last_name || ''} ${studentData.first_name || ''}`.trim(),
            first_name: studentData.first_name || '',
            last_name: studentData.last_name || '',
            full_name: studentData.full_name || `${studentData.last_name || ''} ${studentData.first_name || ''}`.trim(),
            email: studentData.email || '',
            
            student_code: studentProfile.student_code || '',
            admission_year: studentProfile.admission_year || null,
            student_status: studentProfile.student_status || 'active',
            
            major: {
                major_id: major.major_id || null,
                major_code: major.major_code || '',
                major_name: major.major_name || '',
                department: {
                    department_id: department.department_id || null,
                    department_code: department.department_code || '',
                    department_name: department.department_name || ''
                }
            }
        };
    }

    formatClassData(classData) {
        const rawData = classData.toJSON ? classData.toJSON() : classData;
        
        // Extract all lecturers from class_lecturer array
        const classLecturers = rawData.class_lecturer || [];
        const primaryLecturer = classLecturers.find(cl => cl.is_primary);
        
        // Format all lecturers
        const lecturers = classLecturers
        .filter(cl => cl.lecturer && cl.lecturer.user)
        .map(cl => ({
            class_lecturer_id: cl.class_lecturer_id,
            lecturer_id: cl.lecturer.user_id,  // Add this for consistency
            user_id: cl.lecturer.user_id,
            lecturer_code: cl.lecturer.lecturer_code,
            name: cl.lecturer.user.full_name,
            email: cl.lecturer.user.email,
            is_primary: cl.is_primary,
            is_active: cl.is_active,
            notes: cl.notes
        }));
        
        return {
            class_id: rawData.class_id,
            class_code: rawData.class_code,
            class_name: rawData.class_name,
            
            course: {
                course_id: rawData.course?.course_id,
                course_code: rawData.course?.course_code,
                course_name: rawData.course?.course_name,
                credits: rawData.course?.credits,
                department: {
                    department_id: rawData.course?.department?.department_id,
                    department_code: rawData.course?.department?.department_code,
                    department_name: rawData.course?.department?.department_name
                }
            },
            
            semester: {
                semester_id: rawData.semester?.semester_id,
                semester_code: rawData.semester?.semester_code,
                semester_name: rawData.semester?.semester_name,
                academic_year: rawData.semester?.academic_year
            },
            
            lecturers: lecturers,
            primary_lecturer: primaryLecturer ? {
                class_lecturer_id: primaryLecturer.class_lecturer_id,
                lecturer_id: primaryLecturer.lecturer?.user_id,  // Add this
                user_id: primaryLecturer.lecturer?.user_id,
                lecturer_code: primaryLecturer.lecturer?.lecturer_code,
                name: primaryLecturer.lecturer?.user?.full_name,
                email: primaryLecturer.lecturer?.user?.email
            } : null,
            
            enrollment: {
                current: rawData.current_enrollment || 0,
                max: rawData.max_capacity || 0,
                available: (rawData.max_capacity || 0) - (rawData.current_enrollment || 0),
                percentage: rawData.max_capacity > 0 
                    ? Math.round(((rawData.current_enrollment || 0) / rawData.max_capacity) * 100) 
                    : 0
            },
            
            class_type: rawData.class_type,
            class_status: rawData.class_status,
            start_date: rawData.start_date,
            end_date: rawData.end_date,
            notes: rawData.notes,
            created_by: rawData.created_by,
            creator: rawData.creator ? {
                user_id: rawData.creator.user_id,
                name: rawData.creator.full_name
            } : null,
            created_at: rawData.created_at,
            updated_at: rawData.updated_at
        };
    }

    async addLecturerToClass(classId, lecturerId, isPrimary) {
        try {
            const result = await this.repository.addLecturerToClass(
                classId,
                lecturerId,
                isPrimary
            );

            if (!result.success) {
                return result;
            }

            return {
                success: true,
                message: 'Lecturer added to class successfully',
                data: result.data
            };
        } catch (error) {
            throw new Error(`Service Error - addLecturerToClass: ${error.message}`);
        }
    }

    async removeLecturerFromClass(classId, lecturerId) {
        try {
            const result = await this.repository.removeLecturerFromClass(classId, lecturerId);

            if (!result.success) {
                return result;
            }

            return {
                success: true,
                message: 'Lecturer removed from class successfully'
            };
        } catch (error) {
            throw new Error(`Service Error - removeLecturerFromClass: ${error.message}`);
        }
    }

    async restoreLecturerToClass(classId, lecturerId) {
        try {
            const result = await this.repository.restoreLecturerToClass(classId, lecturerId);

            if (!result.success) {
                return result;
            }

            return {
                success: true,
                message: 'Lecturer restored to class successfully'
            };
        } catch (error) {
            throw new Error(`Service Error - restoreLecturerToClass: ${error.message}`);
        }
    }

    async updateClassLecturer(classId, lecturerId, updates) {
        try {
            const result = await this.repository.updateClassLecturer(classId, lecturerId, updates);

            if (!result.success) {
                return result;
            }

            return {
                success: true,
                message: 'Lecturer updated successfully',
                data: result.data
            };
        } catch (error) {
            throw new Error(`Service Error - updateClassLecturer: ${error.message}`);
        }
    }

    // Auto-create default grade components for a class
    async createDefaultGradeComponents(classId) {
        try {
            const { GradeComponents } = require('../models');
            
            const defaultComponents = [
                {
                    class_id: classId,
                    component_name: 'Attendance',
                    component_type: 'attendance',
                    weight: 0.10,
                    max_score: 20,
                    order_index: 1,
                    is_active: true
                },
                {
                    class_id: classId,
                    component_name: 'Mini Test',
                    component_type: 'mini_test',
                    weight: 0.10,
                    max_score: 20,
                    order_index: 2,
                    is_active: true
                },
                {
                    class_id: classId,
                    component_name: 'Assignment',
                    component_type: 'assignment',
                    weight: 0.10,
                    max_score: 20,
                    order_index: 3,
                    is_active: true
                },
                {
                    class_id: classId,
                    component_name: 'Lab Work',
                    component_type: 'lab_work',
                    weight: 0.10,
                    max_score: 20,
                    order_index: 4,
                    is_active: true
                },
                {
                    class_id: classId,
                    component_name: 'Midterm Exam',
                    component_type: 'exam_midterm',
                    weight: 0.30,
                    max_score: 20,
                    order_index: 5,
                    is_active: true
                },
                {
                    class_id: classId,
                    component_name: 'Final Exam',
                    component_type: 'exam_final',
                    weight: 0.30,
                    max_score: 20,
                    order_index: 6,
                    is_active: true
                }
            ];

            await GradeComponents.bulkCreate(defaultComponents);
            console.log(`Created default grade components for class ${classId}`);
        } catch (error) {
            throw new Error(`Failed to create default grade components: ${error.message}`);
        }
    }
}

module.exports = new ClassService();