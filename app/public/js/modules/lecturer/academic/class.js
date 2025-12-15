import * as Utils from './utils.js';

const API_BASE = '/lecturer/api';

const state = {
    page: 1,
    limit: 6,
    courseId: null,
    courseName: '',
    semesterId: null,
    semesterName: '',
    isHeadLecturer: false
};

/* --- API SERVICE --- */
const AcademicService = {
    getClasses: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await fetch(`${API_BASE}/classes?${query}`);
        return res.json();
    },
    
    getMyClasses: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await fetch(`${API_BASE}/lecturer/classes?${query}`);
        return res.json();
    },
    
    getLecturersForSelect: async () => {
        try {
            const res = await fetch(`${API_BASE}/lecturers?limit=1000&is_active=true`);
            return res.json();
        } catch (e) {
            console.error('Error fetching lecturers:', e);
            return { data: [] };
        }
    },
    
    checkHeadLecturer: async () => {
        try {
            const res = await fetch(`${API_BASE}/check-head-lecturer`);
            return res.json();
        } catch (e) {
            console.error('Error checking head lecturer:', e);
            return { success: false, isHeadLecturer: false };
        }
    }
};

/* --- DATA LOADING --- */
async function loadClasses() {
    Utils.showLoading('classTableBody', 8);
    
    try {
        const params = {
            page: state.page,
            limit: state.limit,
            search: document.getElementById('classSearch')?.value.trim() || '',
            class_status: document.getElementById('classStatusFilter')?.value || ''
        };

        if (state.courseId) params.course_id = parseInt(state.courseId);
        if (state.semesterId) params.semester_id = parseInt(state.semesterId);

        if (state.isHeadLecturer) {
            const lecturerFilter = document.getElementById('lecturerFilter')?.value;
            if (lecturerFilter) {
                params.lecturer_id = lecturerFilter;
            }
        }

        Object.keys(params).forEach(k => {
            const v = params[k];
            if (v === null || v === undefined || v === '' || Number.isNaN(v)) {
                delete params[k];
            }
        });

        // Dùng chung 1 endpoint - backend sẽ tự động filter dựa trên role
        const res = await AcademicService.getClasses(params);

        if (res && res.data) {
            const totalEl = document.getElementById('totalClasses');
            if (totalEl) totalEl.textContent = res.total || res.data.length || 0;
            
            document.getElementById('classTableBody').innerHTML = renderClassesTable(res.data);
            document.getElementById('pagination-class').innerHTML = renderPagination(res.total_pages, res.current_page);
        } else {
            document.getElementById('classTableBody').innerHTML = '<tr><td colspan="9" class="text-center">Không có dữ liệu</td></tr>';
        }
    } catch (err) {
        console.error('loadClasses error', err);
        Utils.showError('classTableBody', err.message, 9);
    }
}

async function loadLecturersForFilter() {
    // Only show lecturer filter for head-lecturers
    const filterItem = document.querySelector('.lecturer-filter-item');
    
    if (!state.isHeadLecturer) {
        if (filterItem) filterItem.style.display = 'none';
        return;
    }
    
    if (filterItem) filterItem.style.display = 'block';
    
    try {
        const res = await AcademicService.getLecturersForSelect();
        const lecturers = Array.isArray(res) ? res : (res.data || []);
        
        const filterSelect = document.getElementById('lecturerFilter');
        if (filterSelect) {
            filterSelect.innerHTML = '<option value="">Tất cả giảng viên</option>' +
                lecturers.map(l => {
                    const userId = l.user_id || l.id || '';
                    const code = l.lecturer_code || l.Lecturer?.lecturer_code || '';
                    const name = l.full_name || l.name || `${l.first_name || ''} ${l.last_name || ''}`.trim();
                    const label = code && name ? `${code} - ${name}` : (name || code);
                    return `<option value="${userId}">${Utils.escapeHtml(label)}</option>`;
                }).join('');
        }
    } catch (e) {
        console.error('Error loading lecturers for filter:', e);
    }
}

/* --- RENDER TABLE --- */
function renderClassesTable(data) {
    if (!data || !data.length) {
        return '<tr><td colspan="9" class="text-center">Không có dữ liệu</td></tr>';
    }

    return data.map(cls => {
        const jsName = (cls.class_name || cls.class_code || '')
            .replace(/'/g, "\\'")
            .replace(/"/g, '&quot;');

        return `
        <tr>
            <td><span class="code-badge">${Utils.escapeHtml(cls.class_code)}</span></td>
            <td class="fw-bold" style="color: var(--primary-color)">
                ${Utils.escapeHtml(cls.class_name || cls.class_code)}
            </td>
            <td>${Utils.escapeHtml(cls.course?.course_code || '-')}</td>
            <td>${Utils.escapeHtml(cls.semester?.semester_name || '-')}</td>
            <td>${Utils.escapeHtml(cls.lecturer?.name || '-')}</td>
            <td class="text-center">
                <span class="enrollment-badge">
                    ${cls.enrollment?.current || 0}/${cls.enrollment?.max || 0}
                </span>
            </td>
            <td>${Utils.getClassTypeBadge(cls.class_type)}</td>
            <td>${Utils.getClassStatusBadge(cls.class_status)}</td>
            <td class="text-center">
                <div class="action-buttons">
                    <button type="button" class="btn-icon btn-view" 
                            onclick="window.lecturerClassManager.viewStudents(${cls.class_id}, '${jsName}')" 
                            title="Xem học sinh">
                        <i class="fa-solid fa-users"></i>
                    </button>
                </div>
            </td>
        </tr>`;
    }).join('');
}

function renderPagination(totalPages, currentPage) {
    if (!totalPages || totalPages <= 1) return '';
    return `
        <div class="pagination-controls">
            <button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} 
                    onclick="window.lecturerClassManager.goToPage(${currentPage - 1})">
                <i class="fa-solid fa-chevron-left"></i>
            </button>
            <span class="page-info">Trang ${currentPage} / ${totalPages}</span>
            <button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} 
                    onclick="window.lecturerClassManager.goToPage(${currentPage + 1})">
                <i class="fa-solid fa-chevron-right"></i>
            </button>
        </div>
    `;
}

/* --- EVENT LISTENERS --- */
function setupEventListeners() {
    document.getElementById('searchClassBtn')?.addEventListener('click', () => { 
        state.page = 1; 
        loadClasses(); 
    });
    
    document.getElementById('classSearch')?.addEventListener('keypress', (e) => { 
        if (e.key === 'Enter') { 
            state.page = 1; 
            loadClasses(); 
        } 
    });
    
    document.getElementById('classStatusFilter')?.addEventListener('change', () => { 
        state.page = 1; 
        loadClasses(); 
    });
    
    document.getElementById('lecturerFilter')?.addEventListener('change', () => { 
        state.page = 1; 
        loadClasses(); 
    });
}

const PublicAPI = {
    goToPage: (page) => {
        if (page < 1) return;
        state.page = page;
        loadClasses();
    },
    viewStudents: (classId, className) => {
        const params = new URLSearchParams();
        params.set('classId', classId);
        params.set('className', className);
        window.location.href = `/lecturer/course/semester/class/students?${params.toString()}`;
    }
};

/* --- INIT --- */
document.addEventListener('DOMContentLoaded', async () => {
    window.lecturerClassManager = PublicAPI;

    // Check if head lecturer
    const headCheck = await AcademicService.checkHeadLecturer();
    state.isHeadLecturer = headCheck?.isHeadLecturer || false;
    
    // Show appropriate info message
    const infoDiv = document.getElementById('headLecturerInfo');
    if (infoDiv) {
        if (state.isHeadLecturer) {
            infoDiv.style.display = 'block';
            infoDiv.innerHTML = `
                <div style="padding: 12px; background: #e3f2fd; border-left: 4px solid #1976d2; border-radius: 4px; margin-bottom: 15px;">
                    <i class="fa-solid fa-info-circle"></i> 
                    <strong>Bạn là Trưởng khoa</strong> - Có thể xem tất cả lớp học trong khoa
                </div>
            `;
        }
    }

    // Load lecturer filter ONLY for head-lecturers
    if (state.isHeadLecturer) {
        await loadLecturersForFilter();
    } else {
        // Hide lecturer filter for regular lecturers
        const filterItem = document.querySelector('.lecturer-filter-item');
        if (filterItem) filterItem.style.display = 'none';
    }

    // ... rest of init code
    setupEventListeners();
    loadClasses();
});
