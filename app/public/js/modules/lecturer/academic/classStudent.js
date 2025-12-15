import * as Utils from './utils.js';

const API_BASE = '/lecturer/api';

const state = {
    classId: null,
    classData: null,
    studentSearch: '',
    enrollmentTypeFilter: '',
    enrollmentStatusFilter: ''
};

/* --- API SERVICE --- */
const AcademicService = {
    getClassById: async (id) => {
        const res = await fetch(`${API_BASE}/classes/${id}`);
        return res.json();
    },
    
    getClassStudents: async (classId) => {
        const res = await fetch(`${API_BASE}/classes/${classId}/students`);
        return res.json();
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

function displayClassInfo(classData) {
    document.getElementById('classInfoName').textContent = 
        classData.class_name || classData.class_code;
    
    document.getElementById('classInfoCourse').textContent = 
        `${classData.course?.course_code || ''} - ${classData.course?.course_name || ''}`;
    
    document.getElementById('classInfoSemester').textContent = 
        classData.semester?.semester_name || '';
    
    document.getElementById('classInfoLecturer').textContent = 
        classData.lecturer?.name || classData.lecturer?.user?.full_name || '';
    
    document.getElementById('currentEnrollment').textContent = 
        classData.enrollment?.current || 0;
    
    document.getElementById('maxCapacity').textContent = 
        classData.enrollment?.max || 0;

    document.getElementById('currentClassBreadcrumb').textContent = 
        `${classData.class_name || classData.class_code}`;
}

async function loadClassStudents() {
    Utils.showLoading('studentsTableBody', 8);
    
    try {
        const res = await AcademicService.getClassStudents(state.classId);
        
        if (res && res.data) {
            // Apply filters
            let filteredData = res.data;
            
            // Search filter
            if (state.studentSearch) {
                const searchLower = state.studentSearch.toLowerCase();
                filteredData = filteredData.filter(enrollment => {
                    const student = enrollment.student || {};
                    const studentCode = (student.student_code || '').toLowerCase();
                    const fullName = (student.full_name || student.name || '').toLowerCase();
                    const email = (student.email || '').toLowerCase();
                    return studentCode.includes(searchLower) || 
                           fullName.includes(searchLower) || 
                           email.includes(searchLower);
                });
            }
            
            // Enrollment type filter
            if (state.enrollmentTypeFilter) {
                filteredData = filteredData.filter(enrollment => 
                    enrollment.enrollment_type === state.enrollmentTypeFilter
                );
            }
            
            // Enrollment status filter
            if (state.enrollmentStatusFilter) {
                filteredData = filteredData.filter(enrollment => 
                    enrollment.enrollment_status === state.enrollmentStatusFilter
                );
            }
            
            document.getElementById('studentsTableBody').innerHTML = 
                renderStudentsTable(filteredData);
        } else {
            document.getElementById('studentsTableBody').innerHTML = 
                '<tr><td colspan="8" class="text-center">Không có học sinh</td></tr>';
        }
    } catch (err) {
        console.error('Error loading students:', err);
        Utils.showError('studentsTableBody', err.message || 'Không thể tải danh sách', 8);
    }
}

/* --- RENDER --- */
function renderStudentsTable(students) {
    if (!students || students.length === 0) {
        return '<tr><td colspan="8" class="text-center">Không có học sinh</td></tr>';
    }

    return students.map(enrollment => {
        const student = enrollment.student || {};
        const student_code = student.student_code || '';
        const full_name = student.full_name || student.name || '';
        const email = student.email || '';
        const major_name = student.major?.major_name || '';
        const admission_year = student.admission_year || '';
        
        const enrollDate = enrollment.enrollment_date 
            ? new Date(enrollment.enrollment_date).toLocaleDateString('vi-VN')
            : '-';
        
        const enrollStatus = enrollment.enrollment_status || 'enrolled';
        const enrollType = enrollment.enrollment_type || 'regular';

        return `
            <tr>
                <td><span class="code-badge">${Utils.escapeHtml(student_code)}</span></td>
                <td class="fw-bold">${Utils.escapeHtml(full_name)}</td>
                <td>${Utils.escapeHtml(email)}</td>
                <td>${Utils.escapeHtml(major_name)}</td>
                <td class="text-center">${admission_year || '-'}</td>
                <td>${getEnrollmentTypeBadge(enrollType)}</td>
                <td>${getEnrollmentStatusBadge(enrollStatus)}</td>
                <td>${enrollDate}</td>
            </tr>
        `;
    }).join('');
}

function getEnrollmentTypeBadge(type) {
    const map = {
        'regular': '<span class="enrollment-type-badge enrollment-type-regular">Thông thường</span>',
        'retake': '<span class="enrollment-type-badge enrollment-type-retake">Học lại</span>',
        'improve': '<span class="enrollment-type-badge enrollment-type-improve">Cải thiện</span>'
    };
    return map[type] || Utils.escapeHtml(type || 'regular');
}

function getEnrollmentStatusBadge(status) {
    const map = {
        'enrolled': '<span class="enrollment-status-badge enrollment-status-enrolled">Đang học</span>',
        'dropped': '<span class="enrollment-status-badge enrollment-status-dropped">Đã rút</span>',
        'completed': '<span class="enrollment-status-badge enrollment-status-completed">Hoàn thành</span>'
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
function init() {
    const urlParams = new URLSearchParams(window.location.search);
    state.classId = urlParams.get('classId');

    if (!state.classId || isNaN(state.classId)) {
        alert('Không tìm thấy thông tin lớp học hợp lệ');
        window.location.href = '/lecturer/course/semester/class';
        return;
    }

    state.classId = parseInt(state.classId);

    loadClassInfo();
    loadClassStudents();
    setupEventListeners();
}

document.addEventListener('DOMContentLoaded', () => {
    init();
});