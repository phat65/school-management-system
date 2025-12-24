import { AcademicService } from './api.service.js';
import * as Utils from './utils.js';
import { ConfirmModal } from '/js/components/confirm-modal.js';

const i18n = (window.i18nData && window.i18nData.semesterManager) || {
    table: {
        noData: "Không có dữ liệu",
        statusDeleted: "Đã xóa",
        btnView: "Xem lớp học",
        btnEdit: "Sửa thông tin học kỳ",
        btnDelete: "Xóa học kỳ",
        btnRestore: "Khôi phục"
    },
    pagination: { prev: "Trước", next: "Sau", pageInfo: "Trang %s / %s" },
    modal: {
        addTitle: "Thêm học kỳ mới",
        editTitle: "Cập nhật học kỳ"
    },
    messages: {
        loading: "Đang tải...",
        saving: "Đang lưu...",
        updateSuccess: "Cập nhật thành công!",
        addSuccess: "Thêm mới Thành công!",
        actionFailed: "Thao tác thất bại!",
        systemError: "Lỗi hệ thống: ",
        notFound: "Không tìm thấy dữ liệu",
        loadError: "Lỗi tải dữ liệu: ",
        deleteConfirm: "Bạn có chắc chắn muốn xóa học kỳ này không?",
        deleteSuccess: "Đã xóa thành công!",
        deleteFailed: "Xóa thất bại!",
        restoreConfirm: "Bạn có muốn khôi phục học kỳ này không?",
        restoreSuccess: "Đã khôi phục thành công!",
        restoreFailed: "Khôi phục thất bại!",
        networkError: "Lỗi mạng: "
    },
    breadcrumb: {
        course: "Khóa học",
        semester: "Học kỳ"
    },
    confirm: {
        btnDelete: "Xóa",
        titleDelete: "Xóa Học kỳ",
        btnRestore: "Khôi phục",
        titleRestore: "Khôi phục Học kỳ"
    }
};

const formatString = (str, ...args) => str.replace(/%s/g, () => args.shift() || "");

const state = {
    page: 1,
    limit: 7,
    editingId: null,
    courseId: null,
    courseName: ''
};

/* --- DATA LOADING --- */

async function loadSemesters() {
    Utils.showLoading('semesterTableBody', 6);

    try {
        const params = {
            page: state.page,
            limit: state.limit,
            search: document.getElementById('semesterSearch')?.value.trim() || '',
            is_active: document.getElementById('semesterStatusFilter')?.value || ''
        };
        
        if (params.is_active === '') delete params.is_active;

        const res = await AcademicService.getSemesters(params);

        if (res && res.data) {
            const totalEl = document.getElementById('totalSemesters');
            if (totalEl) totalEl.textContent = res.total || res.data.length || 0;
            
            document.getElementById('semesterTableBody').innerHTML = renderSemestersTable(res.data);
            document.getElementById('pagination-semester').innerHTML = renderPagination(res.total_pages, res.current_page);
        } else {
            document.getElementById('semesterTableBody').innerHTML = `<tr><td colspan="7" class="text-center">${i18n.table.noData}</td></tr>`;
        }
    } catch (err) {
        console.error('loadSemesters error', err);
        Utils.showError('semesterTableBody', err.message, 7);
    }
}

/* --- RENDER TABLE --- */

function renderSemestersTable(data) {
    if (!data || !data.length) {
        return `<tr><td colspan="7" class="text-center">${i18n.table.noData}</td></tr>`;
    }
    
    return data.map((semester, index) => {
        const jsName = (semester.semester_name || '').replace(/'/g, "\\'").replace(/"/g, '\\"');
        const enrollDate = semester.enrollment_date 
            ? new Date(semester.enrollment_date).toLocaleDateString('vi-VN') 
            : '-';
        const stt = (state.page - 1) * state.limit + index + 1;
        
        // Check if inactive (not active means deleted/inactive)
        const isInactive = semester.is_active === false;
        const rowClass = isInactive ? 'deleted-row' : '';
        const opacity = isInactive ? 'opacity: 0.5;' : '';
        
        return `
            <tr class="${rowClass}" style="${opacity}">
                <td class="text-center">${stt}</td>
                <td><span class="code-badge">${Utils.escapeHtml(semester.semester_code)}</span></td>
                <td class="fw-bold" style="color: #1565c0">${Utils.escapeHtml(semester.semester_name)}</td>
                <td>${Utils.escapeHtml(semester.academic_year)}</td>
                <td>${enrollDate}</td>
                <td>${isInactive ? `<span class="status-badge status-deleted">${i18n.table.statusDeleted}</span>` : Utils.getStatusBadge(semester.is_active)}</td>
                <td class="text-center">
                    <div class="action-buttons">
                        ${isInactive ? `
                            <button type="button" class="btn-icon btn-restore" 
                                onclick="window.semesterManager.restore(${semester.semester_id})" 
                                title="${i18n.table.btnRestore}">
                                <i class="fa-solid fa-rotate-left"></i>
                            </button>
                        ` : `
                            <button type="button" class="btn-icon btn-view" 
                                onclick="window.semesterManager.goToClass(${semester.semester_id}, '${jsName}')" 
                                title="${i18n.table.btnView}">
                                <i class="fa-solid fa-chalkboard-user"></i>
                            </button>
                            <button type="button" class="btn-icon btn-edit" 
                                onclick="window.semesterManager.edit(${semester.semester_id})" 
                                title="${i18n.table.btnEdit}">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                            <button type="button" class="btn-icon btn-delete" 
                                onclick="window.semesterManager.delete(${semester.semester_id})" 
                                title="${i18n.table.btnDelete}">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        `}
                    </div>
                </td>
            </tr>
        `;
    }).join('');
}

function renderPagination(totalPages, currentPage) {
    if (!totalPages || totalPages <= 1) return '';
    return `
        <div class="pagination-controls">
            <button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} 
                    onclick="window.semesterManager.goToPage(${currentPage - 1})">
                ${i18n.pagination.prev}
            </button>
            <span class="page-info">${formatString(i18n.pagination.pageInfo, currentPage, totalPages)}</span>
            <button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} 
                    onclick="window.semesterManager.goToPage(${currentPage + 1})">
                ${i18n.pagination.next}
            </button>
        </div>
    `;
}

/* --- MODAL & FORM HANDLING --- */

function openModal(mode, data = null) {
    const modal = document.getElementById('semesterModal');
    const form = document.getElementById('semesterForm');
    const title = document.getElementById('semesterModalTitle');

    form.reset();

    if (mode === 'edit' && data) {
        state.editingId = data.semester_id;
        title.textContent = i18n.modal.editTitle;
        document.getElementById('semester_code').value = data.semester_code || '';
        document.getElementById('semester_name').value = data.semester_name || '';
        document.getElementById('academic_year').value = data.academic_year || '';
        if (data.enrollment_date) {
            document.getElementById('enrollment_date').value = new Date(data.enrollment_date).toISOString().split('T')[0];
        }
    } else {
        state.editingId = null;
        title.textContent = i18n.modal.addTitle;
    }

    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('semesterModal').style.display = 'none';
    state.editingId = null;
}

async function handleFormSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('.btn-save');
    const oldText = btn?.innerHTML;
    if (btn) { btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${i18n.messages.saving}`; btn.disabled = true; }

    try {
        const formData = new FormData(form);
        const body = {
            semester_code: formData.get('semester_code'),
            semester_name: formData.get('semester_name'),
            academic_year: formData.get('academic_year'),
            enrollment_date: formData.get('enrollment_date'),
            is_active: true  // Always set to true when creating/editing
        };

        let res;
        if (state.editingId) {
            res = await AcademicService.updateSemester(state.editingId, body);
        } else {
            res = await AcademicService.createSemester(body);
        }

        if (res && res.success) {
            if(state.editingId) {
                window.showToast('success', i18n.messages.updateSuccess);
            } else {
                window.showToast('success', i18n.messages.addSuccess);
            }
            closeModal();
            loadSemesters();
        } else {
            window.showToast('error', res.message || i18n.messages.actionFailed);
        }
    } catch (err) {
        console.error(err);
        window.showToast('error', i18n.messages.systemError + (err.message || err));
    } finally {
        if (btn) { btn.innerHTML = oldText; btn.disabled = false; }
    }
}

/* --- CRUD API --- */

async function editSemester(id) {
    try {
        const res = await AcademicService.getSemesterById(id);
        if (res && (res.data || res.semester_id)) {
            openModal('edit', res.data || res);
        } else {
            window.showToast('error', i18n.messages.notFound);
        }
    } catch (e) {
        window.showToast('error', i18n.messages.loadError + e.message);
    }
}

function deleteSemester(id) {
    ConfirmModal.show(
        i18n.messages.deleteConfirm,
        async () => {
            try {
                const res = await AcademicService.deleteSemester(id);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.deleteSuccess);
                    loadSemesters();
                } else {
                    window.showToast('error', res.message || i18n.messages.deleteFailed);
                }
            } catch (e) {
                window.showToast('error', i18n.messages.networkError + e.message);
            }
        },
        i18n.confirm.btnDelete, i18n.confirm.titleDelete
    );
}

function restoreSemester(id) {
    ConfirmModal.show(
        i18n.messages.restoreConfirm,
        async () => {
            try {
                const res = await AcademicService.restoreSemester(id);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.restoreSuccess);
                    loadSemesters();
                } else {
                    window.showToast('error', res.message || i18n.messages.restoreFailed);
                }
            } catch (e) {
                window.showToast('error', i18n.messages.systemError + (e.message || e));
            }
        },
        i18n.confirm.btnRestore, i18n.confirm.titleRestore
    );
}

/* --- EVENTS --- */

function setupEventListeners() {
    const addBtn = document.getElementById('addSemesterBtn');
    if (addBtn) addBtn.addEventListener('click', () => openModal('add'));

    document.getElementById('searchSemesterBtn')?.addEventListener('click', () => { state.page = 1; loadSemesters(); });
    document.getElementById('semesterSearch')?.addEventListener('keypress', (e) => { 
        if (e.key === 'Enter') { state.page = 1; loadSemesters(); } 
    });
    document.getElementById('semesterStatusFilter')?.addEventListener('change', () => { state.page = 1; loadSemesters(); });
    document.getElementById('semesterForm')?.addEventListener('submit', handleFormSubmit);   

    window.addEventListener('click', (e) => {
        if (e.target.classList?.contains('modal-overlay')) {
            const id = e.target.id;
            if (id === 'semesterModal') closeModal();
        }
    });

    document.querySelectorAll('.close-modal-btn, .btn-cancel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.getAttribute('data-modal');
            if (modal === 'semester') closeModal();
        });
    });
}

/* --- PUBLIC API & INIT --- */

const PublicAPI = {
    edit: editSemester,
    delete: deleteSemester,
    restore: restoreSemester,
    goToPage: (page) => {
        if (page < 1) return;
        state.page = page;
        loadSemesters();
    },
    goToClass: (semesterId, semesterName = '') => {
        const params = new URLSearchParams();
        params.set('semesterId', semesterId);
        params.set('semesterName', semesterName);

        if (state.courseId) {
            params.set('courseId', state.courseId);
            params.set('courseName', state.courseName);
        }

        window.location.href = `/assistant/course/semester/class?${params.toString()}`;
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.semesterManager = PublicAPI;
    
    const urlParams = new URLSearchParams(window.location.search);
    state.courseId = urlParams.get('courseId');
    state.courseName = urlParams.get('courseName') || '';

    if (state.courseId || state.courseName) {
        const breadcrumb = document.querySelector('.breadcrumb-nav');
        if (breadcrumb) {
            breadcrumb.innerHTML = `
                <span class="breadcrumb-item">
                    <i class="fa-solid fa-book"></i> ${i18n.breadcrumb.course}
                </span>
                <i class="fa-solid fa-chevron-right"></i>
                <span class="breadcrumb-item active">
                    <i class="fa-solid fa-calendar-alt"></i> ${Utils.escapeHtml(state.courseName || i18n.breadcrumb.semester)}
                </span>
            `;
        }
    }

    setupEventListeners();
    loadSemesters();
});