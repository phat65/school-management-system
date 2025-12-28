import { AcademicService } from './api.service.js';
import * as Utils from './utils.js';
import { ConfirmModal } from '/js/components/confirm-modal.js';

const i18n = (window.i18nData && window.i18nData.courseManager) || {
    table: {
        noData: "Không có dữ liệu",
        statusDeleted: "Đã xóa",
        btnView: "Xem học kỳ",
        btnEdit: "Chỉnh sửa",
        btnDelete: "Xóa",
        btnRestore: "Khôi phục"
    },
    pagination: { prev: "Trước", next: "Sau", pageInfo: "Trang %s / %s" },
    modal: {
        addTitle: "Thêm khóa học",
        editTitle: "Cập nhật khóa học"
    },
    messages: {
        loading: "Đang tải...",
        saving: "Xử lý...",
        success: "Thành công!",
        failed: "Thao tác thất bại!",
        systemError: "Lỗi hệ thống: ",
        loadError: "Lỗi tải dữ liệu: ",
        deleteConfirm: "Bạn có chắc chắn muốn xóa khóa học này không?",
        deleteSuccess: "Xóa thành công!",
        deleteFailed: "Xóa thất bại!",
        restoreConfirm: "Bạn có muốn khôi phục khóa học này không?",
        restoreSuccess: "Đã khôi phục thành công!",
        restoreFailed: "Khôi phục thất bại!"
    },
    confirm: {
        btnDelete: "Xóa",
        titleDelete: "Xóa Khóa học",
        btnRestore: "Khôi phục",
        titleRestore: "Khôi phục Khóa học"
    }
};

const formatString = (str, ...args) => str.replace(/%s/g, () => args.shift() || "");

const state = {
    page: 1,
    limit: 10,
    editingId: null,
};

/* --- DATA LOADING --- */

async function loadCourses() {
    Utils.showLoading('courseTableBody', 8);
    try {
        const params = {
            page: state.page,
            limit: state.limit,
            search: document.getElementById('courseSearch')?.value.trim() || '',
            course_type: document.getElementById('courseTypeFilter')?.value || '',
            is_active: document.getElementById('courseStatusFilter')?.value || ''
        };
        if (params.course_type === '') delete params.course_type;
        if (params.is_active === '') delete params.is_active;

        const res = await AcademicService.getCourses(params);
        
        if (res && res.data) {
            const totalEl = document.getElementById('totalCourses');
            if (totalEl) totalEl.textContent = res.total || res.data.length || 0;
            
            document.getElementById('courseTableBody').innerHTML = renderCoursesTable(res.data);
            document.getElementById('pagination-course').innerHTML = renderPagination(res.total_pages, res.current_page);
        } else {
            document.getElementById('courseTableBody').innerHTML = `<tr><td colspan="9" class="text-center">${i18n.table.noData}</td></tr>`;
        }
    } catch (err) {
        console.error('loadCourses error', err);
        Utils.showError('courseTableBody', err.message, 9);
    }
}

/* --- RENDER TABLE --- */



function renderCoursesTable(data) {
    if (!data || !data.length) {
        return `<tr><td colspan="9" class="text-center">${i18n.table.noData}</td></tr>`;
    }

    const typeMapping = {
        'mandatory': { label: 'Bắt buộc', className: 'type-mandatory' },
        'elective':  { label: 'Tự chọn', className: 'type-elective' },
        'general':   { label: 'Đại cương', className: 'type-general' }
    };

    return data.map((course, index) => {
        const jsName = (course.course_name || '').replace(/'/g, "\\'").replace(/"/g, '\\"');
        const stt = (state.page - 1) * state.limit + index + 1;
        
        // Check if inactive
        const isInactive = course.is_active === false;
        const rowClass = isInactive ? 'deleted-row' : '';
        const opacity = isInactive ? 'opacity: 0.5;' : '';

       
        const typeInfo = typeMapping[course.course_type] || { label: course.course_type, className: '' };
        const typeBadgeHtml = `<span class="${typeInfo.className}">${typeInfo.label}</span>`;

        return `
        <tr class="${rowClass}" style="${opacity}">
            <td class="text-center">${stt}</td>
            <td><span class="code-badge">${Utils.escapeHtml(course.course_code)}</span></td>
            
            <td class="fw-bold">
                ${Utils.escapeHtml(course.course_name)}
            </td>

            <td>${typeBadgeHtml}</td>

            <td class="text-center">${course.credits || 0}</td>
            <td class="text-center">${course.theory_hours || 0}</td>
            <td class="text-center">${course.practice_hours || 0}</td>
            <td>${isInactive ? `<span class="status-badge status-deleted">${i18n.table.statusDeleted}</span>` : Utils.getStatusBadge(course.is_active)}</td>
            <td class="text-center">
                <div class="action-buttons">
                    ${isInactive ? `
                        <button type="button" class="btn-icon btn-restore" 
                                onclick="window.courseManager.restore(${course.course_id})" 
                                title="${i18n.table.btnRestore}">
                            <i class="fa-solid fa-rotate-left"></i>
                        </button>
                    ` : `
                        <button type="button" class="btn-icon btn-view" 
                                onclick="window.courseManager.goToSemester(${course.course_id}, '${jsName}')" 
                                title="${i18n.table.btnView}">
                            <i class="fa-solid fa-calendar-alt"></i>
                        </button>
                        <button type="button" class="btn-icon btn-edit" 
                                onclick="window.courseManager.edit(${course.course_id})" 
                                title="${i18n.table.btnEdit}">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" class="btn-icon btn-delete" 
                                onclick="window.courseManager.delete(${course.course_id})" 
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
                    onclick="window.courseManager.goToPage(${currentPage - 1})">
                ${i18n.pagination.prev}
            </button>
            
            <span class="page-info">${formatString(i18n.pagination.pageInfo, currentPage, totalPages)}</span>
            
            <button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} 
                    onclick="window.courseManager.goToPage(${currentPage + 1})">
                ${i18n.pagination.next}
            </button>
        </div>
    `;
}

/* --- MODAL --- */

function openModal(mode, data = null) {
    const modal = document.getElementById('courseModal');
    const form = document.getElementById('courseForm');
    const title = document.getElementById('courseModalTitle');

    form.reset();
    state.editingId = data ? data.course_id : null;

    title.textContent = mode === 'edit' ? i18n.modal.editTitle : i18n.modal.addTitle;

    if (data) {
        document.getElementById('course_code').value = data.course_code || '';
        document.getElementById('course_name').value = data.course_name || '';
        document.getElementById('course_type').value = data.course_type || '';
        document.getElementById('level').value = data.level || '';
        document.getElementById('credits').value = data.credits || '';
        document.getElementById('theory_hours').value = data.theory_hours || 0;
        document.getElementById('practice_hours').value = data.practice_hours || 0;
        document.getElementById('description').value = data.description || '';
        document.getElementById('learning_outcomes').value = data.learning_outcomes || '';
    }

    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('courseModal').style.display = 'none';
    state.editingId = null;
}

/* --- CRUD --- */

async function editCourse(id) {
    try {
        const res = await AcademicService.getCourseById(id);
        if (res && (res.data || res.course_id)) {
            openModal('edit', res.data || res);
        }
    } catch (e) {
        window.showToast('error', i18n.messages.loadError + e.message);
    }
}

function deleteCourse(id) {
    ConfirmModal.show(
        i18n.messages.deleteConfirm,
        async () => {
            try {
                const res = await AcademicService.deleteCourse(id);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.deleteSuccess);
                    loadCourses();
                } else {
                    window.showToast('error', res.message || i18n.messages.deleteFailed);
                }
            } catch (e) {
                window.showToast('error', i18n.messages.systemError + (e.message || e));
            }
        },
        i18n.confirm.btnDelete, i18n.confirm.titleDelete
    );
}

function restoreCourse(id) {
    ConfirmModal.show(
        i18n.messages.restoreConfirm,
        async () => {
            try {
                const res = await AcademicService.restoreCourse(id);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.restoreSuccess);
                    loadCourses();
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

async function handleFormSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('.btn-save');
    const oldText = btn?.innerHTML;
    if (btn) { btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${i18n.messages.saving}`; btn.disabled = true; }

    try {
        const formData = new FormData(form);
        const body = {
            course_code: formData.get('course_code'),
            course_name: formData.get('course_name'),
            course_type: formData.get('course_type'),
            level: formData.get('level') || null,
            credits: parseInt(formData.get('credits')),
            theory_hours: parseInt(formData.get('theory_hours')) || 0,
            practice_hours: parseInt(formData.get('practice_hours')) || 0,
            description: formData.get('description') || null,
            learning_outcomes: formData.get('learning_outcomes') || null,
            is_active: true  // Always set to true when creating/editing
        };

        let res;
        if (state.editingId) {
            res = await AcademicService.updateCourse(state.editingId, body);
        } else {
            res = await AcademicService.createCourse(body);
        }

        if (res && res.success) {
            window.showToast('success', i18n.messages.success);
            closeModal();
            loadCourses();
        } else {
            window.showToast('error', res.message || i18n.messages.failed);
        }
    } catch (err) {
        console.error(err);
        window.showToast('error', i18n.messages.systemError + (err.message || err));
    } finally {
        if (btn) { btn.innerHTML = oldText; btn.disabled = false; }
    }
}

/* --- EVENT LISTENERS --- */

function setupEventListeners() {
    document.getElementById('addCourseBtn')?.addEventListener('click', () => openModal('add'));
    document.getElementById('searchCourseBtn')?.addEventListener('click', () => { state.page = 1; loadCourses(); });
    document.getElementById('courseSearch')?.addEventListener('keypress', (e) => { 
        if (e.key === 'Enter') { state.page = 1; loadCourses(); } 
    });
    document.getElementById('courseTypeFilter')?.addEventListener('change', () => { state.page = 1; loadCourses(); });
    document.getElementById('courseStatusFilter')?.addEventListener('change', () => { state.page = 1; loadCourses(); });
    document.getElementById('courseForm')?.addEventListener('submit', handleFormSubmit);

    window.addEventListener('click', (e) => {
        if (e.target.classList?.contains('modal-overlay')) {
            const id = e.target.id;
            if (id === 'courseModal') closeModal();
        }
    });

    document.querySelectorAll('.close-modal-btn, .btn-cancel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.getAttribute('data-modal');
            if (modal === 'course') closeModal();
        });
    });
}

/* --- PUBLIC API --- */

const PublicAPI = {
    edit: editCourse,
    delete: deleteCourse,
    restore: restoreCourse,
    goToSemester: (courseId, courseName = '') => {
        window.location.href = `/assistant/course/semester?courseId=${courseId}&courseName=${encodeURIComponent(courseName)}`;
    },
    goToPage: (page) => {
        if (page < 1) return;
        state.page = page;
        loadCourses();
    }
};

/* --- INIT --- */

document.addEventListener('DOMContentLoaded', () => {
    window.courseManager = PublicAPI;
    setupEventListeners();
    loadCourses();
});