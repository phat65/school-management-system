    // Paginated, searchable grade class list
    
const EnrollmentRepository = require('../repositories/enrollmentRepository');
const AssistantManagementRepository = require('../repositories/assistantManagementRepository');
const { sequelize } = require('../models');

class EnrollmentService {
    constructor() {
        this.repository = EnrollmentRepository;
        this.assistantRepo = AssistantManagementRepository;
    }

    async getEnrollmentsByStudent(studentId, semesterId = null) {
        try {
            const enrollments = await this.repository.getEnrollmentsByStudent(studentId, semesterId);

            if(!enrollments || enrollments.length === 0) {
                return [];
            }
            const result = enrollments.map(enrollment => this.formatEnrollmentsByStudent(enrollment));
            return result;
        } catch(error) {
            throw new Error(`Service Error - getEnrollmentsByStudent: ${error.message}`);
        }
    }

    formatEnrollmentsByStudent(enrollmentInstance) {
        const enrollmentData = enrollmentInstance.toJSON();
        
        // Extract primary lecturer from class_lecturer array (singular as per model)
        const classLecturers = enrollmentData.class?.class_lecturer || [];
        const primaryLecturer = Array.isArray(classLecturers) 
            ? classLecturers.find(cl => cl.is_primary)?.lecturer
            : classLecturers?.lecturer;
        
        return {
            enrollment_id: enrollmentData.enrollment_id,
            student_id: enrollmentData.student_id,
            class_id: enrollmentData.class_id,
            enrollment_status: enrollmentData.enrollment_status,
            enrollment_type: enrollmentData.enrollment_type,
            enrollment_date: enrollmentData.enrollment_date,

            grades: {
                midterm: enrollmentData.midterm_grade,
                final: enrollmentData.final_grade,
                total: enrollmentData.total_grade,
                letter: enrollmentData.letter_grade,
                gpa: enrollmentData.gpa_value,
                passed: enrollmentData.is_passed
            },

            attendance: {
                total_sessions: enrollmentData.total_sessions,
                attended_sessions: enrollmentData.attended_sessions,
                rate: enrollmentData.attendance_rate
            },

            course: {
                course_id: enrollmentData.class?.course?.course_id,
                course_code: enrollmentData.class?.course?.course_code,
                course_name: enrollmentData.class?.course?.course_name,
                credits: enrollmentData.class?.course?.credits,
                course_type: enrollmentData.class?.course?.course_type,
                theory_hours: enrollmentData.class?.course?.theory_hours,
                practice_hours: enrollmentData.class?.course?.practice_hours,
            },

            class: {
                class_id: enrollmentData.class?.class_id,
                class_code: enrollmentData.class?.class_code,
                class_name: enrollmentData.class?.class_name,
                max_capacity: enrollmentData.class?.max_capacity,
                current_enrollment: enrollmentData.class?.current_enrollment
            },

            lecturer: primaryLecturer ? {
                user_id: primaryLecturer.user_id,
                lecturer_code: primaryLecturer.lecturer_code,
                name: `${primaryLecturer.user?.last_name || ''} ${primaryLecturer.user?.first_name || ''}`.trim(),
                academic_rank: primaryLecturer.academic_rank,
                degree: primaryLecturer.degree,
                email: primaryLecturer.user?.email
            } : null,

            semester: {
                semester_id: enrollmentData.class?.semester?.semester_id,
                semester_code: enrollmentData.class?.semester?.semester_code,
                semester_name: enrollmentData.class?.semester?.semester_name,
                academic_year: enrollmentData.class?.semester?.academic_year,
                enrollment_date: enrollmentData.class?.semester?.enrollment_date,
            },
            
            notes: enrollmentData.notes,
            created_at: enrollmentData.created_at,
            updated_at: enrollmentData.updated_at
        };
    }

    async getAllClassesForGradeManagement(departmentId = null, options = {}) {
        try {
            const classes = await this.repository.getAllClassesWithStudentCount(departmentId, options);
            // repository may return either an array (no pagination) or paginated object
            if (Array.isArray(classes)) return { success: true, data: classes };
            return { success: true, ...classes };
        } catch (err) {
            throw new Error("EnrollmentService - getAllClasses: " + err.message);
        }
    }
    
    async renderClassListForGrade(req, res) {
        try {
            const result = await this.getAllClassesForGradeManagement();
            res.render("management/assistant/grade/class_list", {
                title: "Danh sách lớp",
                classes: result.data
            });
        } catch (e) {
            res.render("management/assistant/grade/class_list", {
                title: "Danh sách lớp",
                classes: [],
                message: "Error loading class list"
            });
        }
    }

    async getStudentsByClassWithGrades(classId) {
        if (!classId) throw new Error("Class ID is required");
        
        const enrollments = await this.repository.getEnrollmentsByClassId(classId);

        const data = enrollments.map(e => ({
            enrollment_id: e.enrollment_id,
            student_id: e.student_id,
            class_id: e.class_id,
            student: e.student, 
            class: e.class,
            mini_test_grade: e.mini_test_grade ?? "",
            assignment_grade: e.assignment_grade ?? "",
            lab_work_grade: e.lab_work_grade ?? "",
            grades_summary: {
                midterm: e.midterm_grade ?? "",
                final: e.final_grade ?? "",
                total: e.total_grade ?? "",
                letter: e.letter_grade ?? "N/A",
                gpa: e.gpa_value ?? ""
            },
            notes: e.notes ?? "",
            attendance_rate: e.attendance_rate ?? null,
            // attendance_grade: Convert attendance_rate (0-100%) to 20-point scale
            // Weight will be applied in calculateTotalAndGPA
            attendance_grade: e.attendance_rate ? (Number(e.attendance_rate) / 100) * 20 : null
        }));

        return { success: true, data, count: data.length };
    }

    /**
     * Auto-recalculate all grades for a class based on current attendance_rate and weights
     * Called when assistant views the grade page to ensure data is fresh
     */
    async autoRecalculateGradesForClass(classId) {
        if (!classId) throw new Error("Class ID is required");

        const transaction = await sequelize.transaction();
        try {
            const weights = await this.getGradeWeights(classId, transaction);
            const enrollments = await this.repository.getEnrollmentsByClassId(classId, transaction);

            for (const e of enrollments) {
                // Calculate fresh attendance_grade from attendance_rate
                const attendanceGrade = e.attendance_rate ? 
                    (Number(e.attendance_rate) / 100) * 20 : null;

                const hasAnyScore = attendanceGrade != null || e.assignment_grade != null || 
                    e.mini_test_grade != null || e.lab_work_grade != null || 
                    e.midterm_grade != null || e.final_grade != null;

                if (!hasAnyScore) continue;

                const scores = {
                    attendance: attendanceGrade,
                    assignment: e.assignment_grade,
                    mini_test: e.mini_test_grade,
                    lab_work: e.lab_work_grade,
                    midterm: e.midterm_grade,
                    final: e.final_grade
                };

                const { total, letter, gpa, is_passed } = this.calculateTotalAndGPA(scores, weights);
                
                await this.repository.updateEnrollment(e.enrollment_id, {
                    attendance_grade: attendanceGrade,
                    total_grade: total, 
                    letter_grade: letter, 
                    gpa_value: gpa,
                    is_passed: is_passed
                }, transaction);
            }

            await transaction.commit();
            return true;
        } catch (err) {
            await transaction.rollback();
            throw new Error("Auto-recalculate grades failed: " + err.message);
        }
    }

    async updateStudentGradesFromExcel(classId, updates) {
        if (!classId) throw new Error("Class ID is required");
        const transaction = await sequelize.transaction();
        try {
            const weights = await this.getGradeWeights(classId, transaction);

            for (const u of updates) {
                const enrollment = await this.repository.getEnrollmentByStudentAndClass(classId, u.studentId, transaction);
                if (!enrollment) continue;

                // Use existing attendance_grade (already calculated from attendance system)
                // Excel should NOT update attendance_grade - it's auto-calculated
                const attendanceGrade = enrollment.attendance_grade ?? null;

                const scores = {
                    attendance: attendanceGrade,
                    mini_test: u.mini_test ?? null,
                    assignment: u.assignment ?? null,
                    lab_work: u.lab_work ?? null,
                    midterm: u.midterm ?? null,
                    final: u.final ?? null
                };

                const { total, letter, gpa, is_passed } = this.calculateTotalAndGPA(scores, weights);

                await this.repository.updateEnrollment(enrollment.enrollment_id, {
                    // attendance_grade NOT updated from Excel - keep existing value
                    mini_test_grade: scores.mini_test,
                    assignment_grade: scores.assignment,
                    lab_work_grade: scores.lab_work,
                    midterm_grade: scores.midterm,
                    final_grade: scores.final,
                    total_grade: total,
                    letter_grade: letter,
                    gpa_value: gpa,
                    is_passed: is_passed,
                    notes: u.notes ?? enrollment.notes
                }, transaction);
            }
            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`EnrollmentService - updateStudentGrades: ${error.message}`);
        }
    }

    async bulkUpdateGrades(updates) {
        const normalize = (v) => (v === "" || v === null || v === undefined ? null : Number(v));
        const transaction = await sequelize.transaction();

        try {
            // Validate all grade values first
            for (const enrollmentId of Object.keys(updates)) {
                const row = updates[enrollmentId];
                const gradeFields = ['attendance_grade', 'assignment_grade', 'mini_test_grade', 'lab_work_grade', 'midterm_grade', 'final_grade'];
                
                for (const field of gradeFields) {
                    if (row[field] !== null && row[field] !== undefined && row[field] !== '') {
                        const value = Number(row[field]);
                        if (!Number.isFinite(value) || value < 0 || value > 20) {
                            throw new Error(`Invalid grade value for ${field}: ${row[field]}. Must be between 0 and 20.`);
                        }
                    }
                }
            }

            for (const enrollmentId of Object.keys(updates)) {
                const enrollment = await this.repository.getEnrollmentById(enrollmentId, transaction);
                if (!enrollment) continue;

                const weights = await this.getGradeWeights(enrollment.class_id, transaction);
                const row = updates[enrollmentId];

                // Calculate attendance_grade from attendance_rate if not provided
                const attendanceGrade = enrollment.attendance_rate ? 
                    (Number(enrollment.attendance_rate) / 100) * 20 : null;

                const scores = {
                    attendance: normalize(row.attendance_grade ?? attendanceGrade),
                    assignment: normalize(row.assignment_grade ?? enrollment.assignment_grade),
                    mini_test: normalize(row.mini_test_grade ?? enrollment.mini_test_grade),
                    lab_work: normalize(row.lab_work_grade ?? enrollment.lab_work_grade),
                    midterm: normalize(row.midterm_grade ?? enrollment.midterm_grade),
                    final: normalize(row.final_grade ?? enrollment.final_grade)
                };

                const { total, letter, gpa, is_passed } = this.calculateTotalAndGPA(scores, weights);

                await this.repository.updateEnrollment(enrollmentId, {
                    attendance_grade: scores.attendance,
                    assignment_grade: scores.assignment,
                    mini_test_grade: scores.mini_test,
                    lab_work_grade: scores.lab_work,
                    midterm_grade: scores.midterm,
                    final_grade: scores.final,
                    total_grade: total,
                    letter_grade: letter,
                    gpa_value: gpa,
                    is_passed: is_passed,
                    notes: row.notes ?? enrollment.notes
                }, transaction);
            }
            await transaction.commit();
            return true;
        } catch (error) {
            await transaction.rollback();
            throw new Error(`EnrollmentService - bulkUpdateGrades: ${error.message}`);
        }
    }

    async getClassesByAssistant(assistantId) {
        const user = await this.assistantRepo.getAssistantById(assistantId);
        if (!user || !user.assistant) throw new Error("Assistant not found");

        const result = await this.repository.getClassesByDepartmentId(user.assistant.department_id);
        if (!result) return [];
        // repository may return a paginated object { data: [...], total, ... }
        if (Array.isArray(result)) return result;
        return result.data || [];
    }

    async getGradeWeights(classId, transaction = null) {
        const components = await this.repository.getGradeComponentsByClass(classId, transaction);
        const weights = {};
        components.forEach(c => { weights[c.component_type] = Number(c.weight); });
        return weights;
    }

    async updateGradeWeightsAndRecalculate(classId, components) {
        if (!classId) throw new Error("Class ID is required");
        
        // Validate total weight = 1
        let totalWeight = 0;
        components.forEach(c => { totalWeight += Number(c.weight || 0); });
        if (Math.abs(totalWeight - 1) > 0.001) throw new Error("Total weight must be 1");

        const transaction = await sequelize.transaction();
        try {
            // Update weights
            for (const c of components) {
                await this.repository.updateGradeComponent(c.component_id, classId, { 
                    weight: Number(c.weight), 
                    is_active: c.is_active ?? 1 
                }, transaction);
            }

            // Recalculate all students
            const weights = await this.getGradeWeights(classId, transaction);
            const enrollments = await this.repository.getEnrollmentsByClassId(classId, transaction);

            for (const e of enrollments) {
                // Calculate attendance_grade from attendance_rate
                const attendanceGrade = e.attendance_rate ? 
                    (Number(e.attendance_rate) / 100) * 20 : null;

                const hasAnyScore = attendanceGrade != null || e.assignment_grade != null || 
                    e.mini_test_grade != null || e.lab_work_grade != null || 
                    e.midterm_grade != null || e.final_grade != null;

                if (!hasAnyScore) continue;

                const scores = {
                    attendance: attendanceGrade,
                    assignment: e.assignment_grade,
                    mini_test: e.mini_test_grade,
                    lab_work: e.lab_work_grade,
                    midterm: e.midterm_grade,
                    final: e.final_grade
                };

                const { total, letter, gpa, is_passed } = this.calculateTotalAndGPA(scores, weights);
                await this.repository.updateEnrollment(e.enrollment_id, {
                    attendance_grade: attendanceGrade,
                    total_grade: total, 
                    letter_grade: letter, 
                    gpa_value: gpa,
                    is_passed: is_passed
                }, transaction);
            }
            await transaction.commit();
            return true;
        } catch (err) {
            await transaction.rollback();
            throw new Error("Update weights failed: " + err.message);
        }
    }

    calculateTotalAndGPA(scores, weights) {
        let total = 0;
        const add = (value, weight) => {
            if (value == null || weight == null) return;
            total += Number(value) * Number(weight);
        };

        // All scores are on 20-point scale, just apply weights
        add(scores.attendance, weights.attendance);
        add(scores.assignment, weights.assignment);
        add(scores.mini_test, weights.mini_test);
        add(scores.lab_work, weights.lab_work);
        add(scores.midterm, weights.exam_midterm);
        add(scores.final, weights.exam_final);

        // Cap total at 20 (20-point scale)
        total = Math.min(Number(total.toFixed(2)), 20);

        let letter = "F", gpa = 0.0, is_passed = false;
        
        // GPA scale based on 20-point scale, converted to 4.0 scale
        if (total >= 18.0) { 
            letter = "A+"; 
            gpa = 4.0; 
            is_passed = true; 
        }
        else if (total >= 16.0) { 
            letter = "A"; 
            gpa = 3.7; 
            is_passed = true; 
        }
        else if (total >= 14.0) { 
            letter = "B+"; 
            gpa = 3.5; 
            is_passed = true; 
        }
        else if (total >= 13.0) { 
            letter = "B"; 
            gpa = 3.0; 
            is_passed = true; 
        }
        else if (total >= 12.0) { 
            letter = "C+"; 
            gpa = 2.5; 
            is_passed = true; 
        }
        else if (total >= 11.0) { 
            letter = "C"; 
            gpa = 2.0; 
            is_passed = true; 
        }
        else if (total >= 10.0) { 
            letter = "D+"; 
            gpa = 1.5; 
            is_passed = true; 
        }
        // Below 10.0 = F (0.0, fail)

        return { total, letter, gpa, is_passed };
    }
}

module.exports = new EnrollmentService();