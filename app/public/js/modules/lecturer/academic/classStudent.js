import * as Utils from './utils.js';

const API_BASE = '/lecturer/api';

const state = {
    classId: null,
    classData: null,
    gradeWeights: {},
    studentSearch: '',
    enrollmentTypeFilter: '',
    enrollmentStatusFilter: ''
};

const i18n = window.i18nData || {
    headers: {
        stt: "STT",
        studentCode: "MSSV",
        fullName: "Họ và tên",
        email: "Email",
        major: "Chuyên ngành",
        admissionYear: "Năm nhập học",
        attendance: "Chuyên cần",
        miniTest: "Mini Test",
        assignment: "Assignment",
        labWork: "Lab Work",
        midterm: "Giữa kỳ",
        final: "Cuối kỳ",
        average: "Trung bình",
        letter: "Điểm chữ",
        gpa: "GPA",
        enrollType: "Loại đăng ký",
        status: "Trạng thái",
        gradeComponent: "Thành phần điểm"
    },
    badges: {
        regular: "Thông thường",
        retake: "Học lại",
        improve: "Cải thiện",
        enrolled: "Đang học",
        dropped: "Đã rút",
        completed: "Hoàn thành"
    },
    messages: {
        noStudents: "Không có học sinh",
        errorLoad: "Không thể tải danh sách",
        errorInvalidClass: "Không tìm thấy thông tin lớp học hợp lệ",
        permissionDenied: "Bạn không có quyền xem danh sách học sinh của lớp này"
    }
};

/* --- HELPER FUNCTIONS --- */
function formatGrade(grade) {
    if (grade === null || grade === undefined || grade === '') {
        return '-';
    }
    
    const numGrade = Number(grade);
    
    if (isNaN(numGrade)) {
        return '-';
    }
    
    return numGrade.toFixed(2);
}


/* --- API SERVICE --- */
const AcademicService = {
    getClassById: async (id) => {
        const res = await fetch(`${API_BASE}/classes/${id}`);
        return res.json();
    },
    
    getClassStudents: async (classId) => {
        const res = await fetch(`${API_BASE}/classes/${classId}/students`);
        const data = await res.json();
        return data;
    },
    
    getGradeWeights: async (classId) => {
        try {
            const res = await fetch(`/lecturer/api/grade-weights/${classId}`);
            const result = await res.json();
            
            if (res.status === 403 || !result.success) {
                return {
                    attendance: 0,
                    mini: 0,
                    assignment: 0,
                    lab: 0,
                    midterm: 0,
                    final: 0
                };
            }
            
            if (result.data) {
                return result.data;
            }
            
            return {
                attendance: 0,
                mini: 0,
                assignment: 0,
                lab: 0,
                midterm: 0,
                final: 0
            };
        } catch (e) {
            console.error('Error fetching grade weights:', e);
            return {
                attendance: 0,
                mini: 0,
                assignment: 0,
                lab: 0,
                midterm: 0,
                final: 0
            };
        }
    }
};

/* --- DATA LOADING --- */
async function loadClassInfo() {
    try {
        const res = await AcademicService.getClassById(state.classId);
        
        if (res && res.data) {
            state.classData = res.data;
            displayClassInfo(res.data);
        }
    } catch (err) {
        console.error('Error loading class info:', err);
    }
}

async function loadGradeWeights() {
    try {
        const weights = await AcademicService.getGradeWeights(state.classId);
        
        // Convert weights from decimal to percentage (multiply by 100)
        state.gradeWeights = {
            attendance: (weights.attendance || 0) * 100,
            mini: (weights.mini || 0) * 100,
            assignment: (weights.assignment || 0) * 100,
            lab: (weights.lab || 0) * 100,
            midterm: (weights.midterm || 0) * 100,
            final: (weights.final || 0) * 100
        };
    } catch (err) {
        console.error('Error loading grade weights:', err);
        state.gradeWeights = {
            attendance: 0,
            mini: 0,
            assignment: 0,
            lab: 0,
            midterm: 0,
            final: 0
        };
    }
}

function displayClassInfo(classData) {
    document.getElementById('classInfoName').textContent = 
        classData.class_name || classData.class_code;
    
    document.getElementById('classInfoCourse').textContent = 
        `${classData.course?.course_code || ''} - ${classData.course?.course_name || ''}`;
    
    document.getElementById('classInfoSemester').textContent = 
        classData.semester?.semester_name || '';
    
    // Display all lecturers
    const lecturers = classData.lecturers || [];
    if (lecturers.length > 0) {
        const lecturerNames = lecturers.map(lec => {
            const name = lec.name || '';
            const isPrimary = lec.is_primary;
            return isPrimary ? `<strong>${Utils.escapeHtml(name)}</strong> (Chủ nhiệm)` : Utils.escapeHtml(name);
        }).join(', ');
        document.getElementById('classInfoLecturer').innerHTML = lecturerNames;
    } else {
        document.getElementById('classInfoLecturer').textContent = '';
    }
    
    document.getElementById('currentEnrollment').textContent = 
        classData.enrollment?.current || 0;
    
    document.getElementById('maxCapacity').textContent = 
        classData.enrollment?.max || 0;

    document.getElementById('currentClassBreadcrumb').textContent = 
        `${classData.class_name || classData.class_code}`;
}

async function loadClassStudents() {
    const tbody = document.getElementById('studentsTableBody');
    const thead = document.getElementById('studentsTableHead');
    
    Utils.showLoading('studentsTableBody', 15);
    
    try {
        const res = await AcademicService.getClassStudents(state.classId);
        
        // Handle permissions error
        if (res && !res.success) {
            const errorMessage = res.message || i18n.messages.permissionDenied;
            tbody.innerHTML = `<tr><td colspan="15" class="text-center">
                <div class="alert alert-warning d-inline-block">
                    <i class="fas fa-lock me-2"></i>${errorMessage}
                </div>
            </td></tr>`;
            thead.innerHTML = '<tr><th></th></tr>';
            return;
        }
        
        // Handle no data
        if (!res || !res.data || res.data.length === 0) {
            tbody.innerHTML = `<tr><td colspan="15" class="text-center">${i18n.messages.noStudents}</td></tr>`;
            thead.innerHTML = `<tr><th>${i18n.messages.noStudents}</th></tr>`;
            return;
        }

        let filteredData = res.data;
        
        if (state.studentSearch) {
            const searchLower = state.studentSearch.toLowerCase();
            filteredData = filteredData.filter(enrollment => {
                const student = enrollment.student || {};
                const studentCode = (student.student_code || '').toLowerCase();
                const fullName = (student.full_name || student.name || student.user?.full_name || '').toLowerCase();
                const email = (student.user?.email || student.email || '').toLowerCase();
                return studentCode.includes(searchLower) || 
                       fullName.includes(searchLower) || 
                       email.includes(searchLower);
            });
        }
        
        if (state.enrollmentTypeFilter) {
            filteredData = filteredData.filter(enrollment => 
                enrollment.enrollment_type === state.enrollmentTypeFilter
            );
        }
        
        if (state.enrollmentStatusFilter) {
            filteredData = filteredData.filter(enrollment => 
                enrollment.enrollment_status === state.enrollmentStatusFilter
            );
        }
        
        renderTableHeaders(thead);
        tbody.innerHTML = renderStudentsTable(filteredData);
        
    } catch (err) {
        console.error('Error loading students:', err);
        Utils.showError('studentsTableBody', err.message || i18n.messages.errorLoad, 15);
    }
}

/* --- RENDER --- */
function renderTableHeaders(thead) {
    const weights = state.gradeWeights;
    
    let html = `
        <tr>
            <th style="width: 50px;" rowspan="2" class="align-middle">${i18n.headers.stt}</th>
            <th style="width: 100px;" rowspan="2" class="align-middle">${i18n.headers.studentCode}</th>
            <th style="width: 200px;" rowspan="2" class="align-middle">${i18n.headers.fullName}</th>
            <th style="width: 250px;" rowspan="2" class="align-middle">${i18n.headers.email}</th>
            <th style="width: 150px;" rowspan="2" class="align-middle">${i18n.headers.major}</th>
            <th style="width: 100px;" rowspan="2" class="align-middle text-center">${i18n.headers.admissionYear}</th>
    `;
    
    let gradeColCount = 0;
    if (weights.attendance > 0) gradeColCount++;
    if (weights.mini > 0) gradeColCount++;
    if (weights.assignment > 0) gradeColCount++;
    if (weights.lab > 0) gradeColCount++;
    if (weights.midterm > 0) gradeColCount++;
    if (weights.final > 0) gradeColCount++;
    
    if (gradeColCount > 0) {
        html += `<th colspan="${gradeColCount}" class="text-center bg-light">${i18n.headers.gradeComponent}</th>`;
    }
    
    html += `
            <th style="width: 100px;" rowspan="2" class="align-middle text-center">${i18n.headers.average}</th>
            <th style="width: 80px;" rowspan="2" class="align-middle text-center">${i18n.headers.letter}</th>
            <th style="width: 80px;" rowspan="2" class="align-middle text-center">${i18n.headers.gpa}</th>
            <th style="width: 120px;" rowspan="2" class="align-middle">${i18n.headers.enrollType}</th>
            <th style="width: 120px;" rowspan="2" class="align-middle">${i18n.headers.status}</th>
        </tr>
        <tr>
    `;
    
    if (weights.attendance > 0) {
        html += `<th style="width: 100px;" class="text-center">${i18n.headers.attendance}<br><small class="text-muted">(${weights.attendance.toFixed(1)}%)</small></th>`;
    }
    
    if (weights.mini > 0) {
        html += `<th style="width: 100px;" class="text-center">${i18n.headers.miniTest}<br><small class="text-muted">(${weights.mini.toFixed(1)}%)</small></th>`;
    }
    
    if (weights.assignment > 0) {
        html += `<th style="width: 100px;" class="text-center">${i18n.headers.assignment}<br><small class="text-muted">(${weights.assignment.toFixed(1)}%)</small></th>`;
    }
    
    if (weights.lab > 0) {
        html += `<th style="width: 100px;" class="text-center">${i18n.headers.labWork}<br><small class="text-muted">(${weights.lab.toFixed(1)}%)</small></th>`;
    }
    
    if (weights.midterm > 0) {
        html += `<th style="width: 100px;" class="text-center">${i18n.headers.midterm}<br><small class="text-muted">(${weights.midterm.toFixed(1)}%)</small></th>`;
    }
    
    if (weights.final > 0) {
        html += `<th style="width: 100px;" class="text-center">${i18n.headers.final}<br><small class="text-muted">(${weights.final.toFixed(1)}%)</small></th>`;
    }
    
    html += `</tr>`;
    
    thead.innerHTML = html;
}

function renderStudentsTable(students) {
    if (!students || students.length === 0) {
        return `<tr><td colspan="16" class="text-center">${i18n.messages.noStudents}</td></tr>`;
    }

    const weights = state.gradeWeights;

    return students.map((enrollment, index) => {
        const student = enrollment.student || {};
        
        const student_code = student.student_code || '';
        const full_name = student.full_name || student.name || student.user?.full_name || '';
        const email = student.user?.email || student.email || '';
        const major_name = student.major?.major_name || '';
        const admission_year = student.admission_year || '';
        
        const enrollStatus = enrollment.enrollment_status || 'enrolled';
        const enrollType = enrollment.enrollment_type || 'regular';

        const grades = enrollment.grades || {};

        const attendanceGrade = enrollment.attendance_grade;

        const stt = index + 1;

        let html = `
            <tr>
                <td class="text-center">${stt}</td>
                <td><span class="code-badge">${Utils.escapeHtml(student_code)}</span></td>
                <td class="fw-bold">${Utils.escapeHtml(full_name)}</td>
                <td>${Utils.escapeHtml(email)}</td>
                <td>${Utils.escapeHtml(major_name)}</td>
                <td class="text-center">${admission_year || '-'}</td>
        `;
        
        if (weights.attendance > 0) {
            html += `<td class="text-center">${formatGrade(attendanceGrade)}</td>`;
        }
        
        if (weights.mini > 0) {
            html += `<td class="text-center">${formatGrade(grades.mini)}</td>`;
        }
        
        if (weights.assignment > 0) {
            html += `<td class="text-center">${formatGrade(grades.assignment)}</td>`;
        }
        
        if (weights.lab > 0) {
            html += `<td class="text-center">${formatGrade(grades.lab)}</td>`;
        }
        
        if (weights.midterm > 0) {
            html += `<td class="text-center">${formatGrade(grades.midterm)}</td>`;
        }
        
        if (weights.final > 0) {
            html += `<td class="text-center">${formatGrade(grades.final)}</td>`;
        }
        
        html += `
                <td class="text-center fw-bold">${formatGrade(grades.total)}</td>
                <td class="text-center fw-bold">${grades.letter || '-'}</td>
                <td class="text-center">${grades.gpa || '-'}</td>
                <td>${getEnrollmentTypeBadge(enrollType)}</td>
                <td>${getEnrollmentStatusBadge(enrollStatus)}</td>
            </tr>
        `;
        
        return html;
    }).join('');
}

function getEnrollmentTypeBadge(type) {
    const map = {
        'regular': `<span class="enrollment-type-badge enrollment-type-regular">${i18n.badges.regular}</span>`,
        'retake': `<span class="enrollment-type-badge enrollment-type-retake">${i18n.badges.retake}</span>`,
        'improve': `<span class="enrollment-type-badge enrollment-type-improve">${i18n.badges.improve}</span>`
    };
    return map[type] || Utils.escapeHtml(type || 'regular');
}

function getEnrollmentStatusBadge(status) {
    const map = {
        'enrolled': `<span class="enrollment-status-badge enrollment-status-enrolled">${i18n.badges.enrolled}</span>`,
        'dropped': `<span class="enrollment-status-badge enrollment-status-dropped">${i18n.badges.dropped}</span>`,
        'completed': `<span class="enrollment-status-badge enrollment-status-completed">${i18n.badges.completed}</span>`
    };
    return map[status] || Utils.escapeHtml(status || 'enrolled');
}

/* --- SEARCH & FILTER --- */
function handleStudentSearch() {
    state.studentSearch = document.getElementById('studentSearch').value.trim();
    state.enrollmentTypeFilter = document.getElementById('enrollmentTypeFilter')?.value || '';
    state.enrollmentStatusFilter = document.getElementById('enrollmentStatusFilter')?.value || '';
    loadClassStudents();
}

/* --- EVENT LISTENERS --- */
function setupEventListeners() {
    document.getElementById('searchStudentBtn')?.addEventListener('click', handleStudentSearch);
    
    document.getElementById('studentSearch')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') {
            handleStudentSearch();
        }
    });
    
    document.getElementById('enrollmentTypeFilter')?.addEventListener('change', handleStudentSearch);
    document.getElementById('enrollmentStatusFilter')?.addEventListener('change', handleStudentSearch);
}

/* --- INIT --- */
async function init() {
    const urlParams = new URLSearchParams(window.location.search);
    state.classId = urlParams.get('classId');

    if (!state.classId || isNaN(state.classId)) {
        alert(i18n.messages.errorInvalidClass);
        window.location.href = '/lecturer/course/semester/class';
        return;
    }

    state.classId = parseInt(state.classId);

    await Promise.all([
        loadClassInfo(),
        loadGradeWeights()
    ]);
    
    await loadClassStudents();
    setupEventListeners();
}

document.addEventListener('DOMContentLoaded', () => {
    init();
});