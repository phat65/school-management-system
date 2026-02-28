import { AcademicService } from './api.service.js';
import * as Utils from './utils.js';
import { ConfirmModal } from '/js/components/confirm-modal.js';

const i18n = (window.i18nData && window.i18nData.classManager) || {
    filter: { allLecturers: "Tất cả giảng viên" },
    table: {
        noData: "Không có dữ liệu",
        btnLecturers: "Quản lý giảng viên",
        btnStudents: "Quản lý học sinh",
        btnEdit: "Chỉnh sửa",
        btnDelete: "Xóa",
        btnRestore: "Khôi phục",
        manageLecturersTitle: "Quản lý Giảng viên - %s",
        noLecturersList: "Chưa có giảng viên nào",
        primaryLecturer: "Giảng viên chính",
        secondaryLecturer: "Giảng viên phụ",
        btnMakePrimary: "Đặt làm giảng viên chính"
    },
    pagination: { prev: "Trước", next: "Sau", pageInfo: "Trang %s / %s" },
    modal: {
        addTitle: "Thêm lớp học",
        editTitle: "Cập nhật lớp học",
        selectDefault: "-- Chọn --",
        noLecturersFound: "-- Không có giảng viên nào --",
        selectLecturer: "-- Chọn giảng viên --"
    },
    messages: {
        loadDropdownError: "Không thể tải đầy đủ danh sách lựa chọn (Giảng viên/Học kỳ/Khóa học)",
        loadDetailError: "Có lỗi khi hiển thị dữ liệu chi tiết",
        processing: "Xử lý...",
        reqCourse: "Vui lòng chọn Khóa học",
        reqSemester: "Vui lòng chọn Học kỳ",
        reqLecturer: "Vui lòng chọn Giảng viên",
        addSuccess: "Thêm mới thành công!",
        updateSuccess: "Cập nhật thành công!",
        serverError: "Có lỗi xảy ra từ server",
        errorPrefix: "Lỗi: ",
        invalidId: "Lỗi: ID lớp học không hợp lệ.",
        notFound: "Không tìm thấy lớp học.",
        deleted: "Lớp học này không còn tồn tại.",
        connectionError: "Lỗi kết nối hoặc lỗi Server: ",
        deleteConfirm: "Bạn có chắc chắn muốn xóa lớp học này không?",
        deleteSuccess: "Đã xóa lớp học thành công",
        deleteFailed: "Xóa thất bại",
        networkError: "Lỗi mạng: ",
        loadLecturersError: "Không thể tải danh sách giảng viên",
        loadLecturersException: "Lỗi khi tải danh sách giảng viên: ",
        selectLecturerWarning: "Vui lòng chọn giảng viên",
        addLecturerSuccess: "Đã thêm giảng viên thành công",
        addLecturerFailed: "Thêm giảng viên thất bại",
        addLecturerError: "Lỗi khi thêm giảng viên: ",
        deleteLecturerConfirm: "Bạn có chắc chắn muốn xóa giảng viên \"%s\" khỏi lớp học này không?",
        deleteLecturerSuccess: "Đã xóa giảng viên thành công",
        deleteLecturerFailed: "Xóa giảng viên thất bại",
        deleteLecturerError: "Lỗi khi xóa giảng viên: ",
        restoreLecturerConfirm: "Bạn có chắc chắn muốn khôi phục giảng viên \"%s\" không?",
        restoreLecturerSuccess: "Đã khôi phục giảng viên thành công",
        restoreLecturerFailed: "Khôi phục giảng viên thất bại",
        restoreLecturerError: "Lỗi khi khôi phục giảng viên: ",
        makePrimarySuccess: "Đã đặt làm giảng viên chính thành công",
        updateFailed: "Cập nhật thất bại",
        updateError: "Lỗi khi cập nhật: "
    },
    breadcrumb: {
        course: "Khóa học",
        class: "Lớp học"
    }
};

const formatString = (str, ...args) => str.replace(/%s/g, () => args.shift() || "");

const state = {
    page: 1,
    limit: 7,
    editingId: null,
    courseId: null,
    courseName: '',
    semesterId: null,
    semesterName: ''
};

/* --- DATA LOADING --- */

async function loadClasses() {
    Utils.showLoading('classTableBody', 9);
    
    try {
        const params = {
            page: state.page,
            limit: state.limit,
            search: document.getElementById('classSearch')?.value.trim() || '',
            class_status: document.getElementById('classStatusFilter')?.value || '',
            lecturer_id: document.getElementById('lecturerFilter')?.value || ''
        };

        if (state.courseId) params.course_id = parseInt(state.courseId);
        if (state.semesterId) params.semester_id = parseInt(state.semesterId);

        Object.keys(params).forEach(k => {
            const v = params[k];
            if (v === null || v === undefined || v === '' || Number.isNaN(v)) {
                delete params[k];
            }
        });

        const query = new URLSearchParams(params).toString();
        const res = await AcademicService.getClasses(query ? Object.fromEntries(new URLSearchParams(query)) : {});

        if (res && res.data) {
            const totalEl = document.getElementById('totalClasses');
            if (totalEl) totalEl.textContent = res.total || res.data.length || 0;
            
            // Sort: cancelled classes at the bottom
            const sortedData = [...res.data].sort((a, b) => {
                const aCancelled = a.class_status === 'cancelled' ? 1 : 0;
                const bCancelled = b.class_status === 'cancelled' ? 1 : 0;
                return aCancelled - bCancelled;
            });
            
            document.getElementById('classTableBody').innerHTML = renderClassesTable(sortedData);
            document.getElementById('pagination-class').innerHTML = renderPagination(res.total_pages, res.current_page);
        } else {
            document.getElementById('classTableBody').innerHTML = `<tr><td colspan="9" class="text-center">${i18n.table.noData}</td></tr>`;
        }
    } catch (err) {
        console.error('loadClasses error', err);
        Utils.showError('classTableBody', err.message, 9);
    }
}

async function loadLecturersForFilter() {
    try {
        const res = await AcademicService.getLecturersForSelect();
        const lecturers = Array.isArray(res) ? res : (res.data || []);
        
        const filterSelect = document.getElementById('lecturerFilter');
        if (filterSelect) {
            filterSelect.innerHTML = `<option value="">${i18n.filter.allLecturers}</option>` +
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
        return `<tr><td colspan="10" class="text-center">${i18n.table.noData}</td></tr>`;
    }

    return data.map((cls, index) => {
        const jsName = (cls.class_name || cls.class_code || '')
            .replace(/'/g, "\\'")
            .replace(/"/g, '&quot;'); 
        const stt = (state.page - 1) * state.limit + index + 1;
        
        const lecturerName = cls.primary_lecturer?.name || 
                           cls.lecturers?.[0]?.name || 
                           '-';

        const isCancelled = cls.class_status === 'cancelled';
        const rowClass = isCancelled ? 'deleted-row' : '';
        const opacity = isCancelled ? 'opacity: 0.5;' : '';

        // Lấy nhãn từ i18n (utils hoặc classManager)
        const typeClass = {
            'regular': 'type-regular',
            'online': 'type-online',
            'hybrid': 'type-hybrid'
        }[cls.class_type] || '';
        const statusClass = {
            'planning': 'status-planning',
            'open': 'status-registration',
            'registration': 'status-registration',
            'in_progress': 'status-ongoing',
            'ongoing': 'status-ongoing',
            'completed': 'status-completed',
            'cancelled': 'status-cancelled'
        }[cls.class_status] || '';

        // Ưu tiên lấy nhãn từ window.i18nData.utils nếu có, fallback sang i18n.table
        const utils = window.i18nData?.utils || {};
        const typeLabel = utils.classType?.[cls.class_type] || utils[`utils_class_${cls.class_type}`] || i18n.table[`type_${cls.class_type}`] || cls.class_type;
        const statusLabel = utils.status?.[cls.class_status] || utils[`utils_status_${cls.class_status}`] || i18n.table[`status_${cls.class_status}`] || cls.class_status;

        return `
        <tr class="${rowClass}" style="${opacity}">
            <td class="text-center">${stt}</td>
            
            <td><span class="code-badge">${Utils.escapeHtml(cls.class_code)}</span></td>
            
            <td class="fw-bold">
                ${Utils.escapeHtml(cls.class_name || cls.class_code)}
            </td>
            
            <td>${Utils.escapeHtml(cls.course?.course_code || '-')}</td>
            <td>${Utils.escapeHtml(cls.semester?.semester_name || '-')}</td>
            
            <td>
                <div style="display: flex; align-items: center; gap: 8px; justify-content: space-between;">
                    <span style="flex: 1;">${Utils.escapeHtml(lecturerName)}${cls.lecturers && cls.lecturers.length > 1 ? ` <span class="badge-secondary" style="font-size: 11px;">(+${cls.lecturers.length - 1})</span>` : ''}</span>
                    ${!isCancelled ? `
                    <button class="btn-icon-sm" 
                            onclick="event.stopPropagation(); classManager.viewLecturers(${cls.class_id}, '${jsName}')" 
                            title="${i18n.table.btnLecturers}"
                            style="background: #1976d2; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer;">
                        <i class="fa-solid fa-user-gear"></i>
                    </button>
                    ` : ''}
                </div>
            </td>
            
            <td class="text-center">
                <span class="enrollment-badge">
                    ${cls.enrollment?.current || 0}/${cls.enrollment?.max || 0}
                </span>
            </td>

            <td><span class="class-type-badge ${typeClass}">${typeLabel}</span></td>
            
            <td><span class="class-status-badge ${statusClass}">${statusLabel}</span></td>
            
            <td class="text-center">
                <div class="action-buttons">
                    ${isCancelled ? `
                        <button type="button" class="btn-icon btn-restore" 
                                onclick="window.classManager.restore(${cls.class_id})" 
                                title="${i18n.table.btnRestore}">
                            <i class="fa-solid fa-rotate-left"></i>
                        </button>
                    ` : `
                        <button type="button" class="btn-icon btn-view" 
                                onclick="window.classManager.viewStudents(${cls.class_id}, '${jsName}')" 
                                title="${i18n.table.btnStudents}">
                            <i class="fa-solid fa-users"></i>
                        </button>
                        <button type="button" class="btn-icon btn-edit" 
                                onclick="window.classManager.edit(${cls.class_id})" 
                                title="${i18n.table.btnEdit}">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" class="btn-icon btn-delete" 
                                onclick="window.classManager.delete(${cls.class_id})" 
                                title="${i18n.table.btnDelete}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    `}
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
                    onclick="window.classManager.goToPage(${currentPage - 1})">
                ${i18n.pagination.prev}
            </button>
            <span class="page-info">${formatString(i18n.pagination.pageInfo, currentPage, totalPages)}</span>
            <button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} 
                    onclick="window.classManager.goToPage(${currentPage + 1})">
                ${i18n.pagination.next}
            </button>
        </div>
    `;
}

/* --- MODAL HANDLING --- */

async function openModal(mode, data = null) {
    const modal = document.getElementById('classModal');
    const form = document.getElementById('classForm');
    const title = document.getElementById('classModalTitle');

    form.reset();
    state.editingId = data ? data.class_id : null;
    title.textContent = mode === 'edit' ? i18n.modal.editTitle : i18n.modal.addTitle;

    const courseSelect = document.getElementById('class_course_id');
    const semesterSelect = document.getElementById('class_semester_id');
    const statusSelect = document.getElementById('class_status');
    
    if(courseSelect) courseSelect.disabled = false;
    if(semesterSelect) semesterSelect.disabled = false;

    // Set status options based on mode
    const statusText = window.i18nData.utils.status;

    if (statusSelect) {
        if (mode === 'edit') {
            statusSelect.innerHTML = `
                <option value="planning">${statusText.planning}</option>
                <option value="open">${statusText.open}</option>
                <option value="in_progress">${statusText.in_progress}</option>
                <option value="completed">${statusText.completed}</option>
            `;
        } else {
            // Add mode: Chỉ hiện Lên kế hoạch & Mở đăng ký
            statusSelect.innerHTML = `
                <option value="planning">${statusText.planning}</option>
                <option value="open">${statusText.open}</option>
            `;
        }
    }

    // Load Dropdown Data - ONLY courses and semesters (lecturers managed separately)
    try {
        const [semestersRes, coursesRes] = await Promise.all([
            AcademicService.getSemesters({ limit: 1000, is_active: true }),
            AcademicService.getCourses({ limit: 1000, is_active: true })
        ]);

        semesterSelect.innerHTML = `<option value="">${i18n.modal.selectDefault}</option>` +
            (semestersRes.data || []).map(s => 
                `<option value="${s.semester_id}">${Utils.escapeHtml(s.semester_name)}</option>`
            ).join('');

        courseSelect.innerHTML = `<option value="">${i18n.modal.selectDefault}</option>` +
            (coursesRes.data || []).map(c => 
                `<option value="${c.course_id}">${Utils.escapeHtml(c.course_code)} - ${Utils.escapeHtml(c.course_name)}</option>`
            ).join('');

    } catch (e) {
        console.error('Error loading dropdowns:', e);
        if(window.showToast) window.showToast('warning', i18n.messages.loadDropdownError);
    }

    // Fill Data (Edit Mode)
    try {
        if (mode === 'edit' && data) {
            document.getElementById('class_code').value = data.class_code || '';
            document.getElementById('class_name').value = data.class_name || '';
            
            const courseId = data.course?.course_id || data.course_id || '';
            const semesterId = data.semester?.semester_id || data.semester_id || '';

            document.getElementById('class_course_id').value = courseId;
            document.getElementById('class_semester_id').value = semesterId;
            
            if(courseSelect) courseSelect.disabled = true;
            if(semesterSelect) semesterSelect.disabled = true;

            document.getElementById('max_capacity').value = data.enrollment?.max || data.max_capacity || 50;
            document.getElementById('class_type').value = data.class_type || 'regular';
            document.getElementById('class_status').value = data.class_status || 'planning';
            
            const safeDate = (dateStr) => {
                if (!dateStr) return '';
                try {
                    return new Date(dateStr).toISOString().split('T')[0];
                } catch (err) {
                    console.warn('Invalid date:', dateStr);
                    return '';
                }
            };

            document.getElementById('start_date').value = safeDate(data.start_date);
            document.getElementById('end_date').value = safeDate(data.end_date);

            document.getElementById('notes').value = data.notes || '';
        } else {
            if (state.courseId) {
                courseSelect.value = state.courseId;
                courseSelect.disabled = true;
            }
            if (state.semesterId) {
                semesterSelect.value = state.semesterId;
                semesterSelect.disabled = true;
            }
            
            document.getElementById('max_capacity').value = 50;
            document.getElementById('class_status').value = 'planning';
            document.getElementById('class_type').value = 'regular';
        }
    } catch (fillError) {
        console.error('Error filling form data:', fillError);
        window.showToast('error', i18n.messages.loadDetailError);
        return;
    }

    modal.style.display = 'flex';
}

function closeModal(type = 'class') {
    document.getElementById(`${type}Modal`).style.display = 'none';
    if (type === 'class') state.editingId = null;
}

/* --- FORM SUBMIT (Updated to use Toast) --- */

async function handleFormSubmit(e) {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('.btn-save');
    const oldText = btn?.innerHTML;
    if (btn) { btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${i18n.messages.processing}`; btn.disabled = true; }

    try {
        const formData = new FormData(form);
        
        const getInt = (elementId) => {
            const el = document.getElementById(elementId);
            return (el && el.value) ? parseInt(el.value) : null;
        };

        const body = {
            class_code: formData.get('class_code'),
            class_name: formData.get('class_name') || null,
            course_id: getInt('class_course_id'),
            semester_id: getInt('class_semester_id'),
            max_capacity: parseInt(formData.get('max_capacity')) || 50,
            class_type: formData.get('class_type'),
            class_status: formData.get('class_status'),
            start_date: formData.get('start_date'),
            end_date: formData.get('end_date'),
            notes: formData.get('notes') || null
        };

        if (!body.course_id) throw new Error(i18n.messages.reqCourse);
        if (!body.semester_id) throw new Error(i18n.messages.reqSemester);

        let res;
        if (state.editingId) {
            res = await AcademicService.updateClass(state.editingId, body);
        } else {
            res = await AcademicService.createClass(body);
        }

        if (res && res.success) {
            window.showToast('success', state.editingId ? i18n.messages.updateSuccess : i18n.messages.addSuccess);
            closeModal('class');
            loadClasses();
        } else {
            // Hiển thị lỗi chi tiết từ server
            window.showToast('error', res?.message || i18n.messages.serverError);
        }
    } catch (err) {
        console.error(err);
        window.showToast('error', i18n.messages.errorPrefix + (err.message || err));
    } finally {
        if (btn) { btn.innerHTML = oldText; btn.disabled = false; }
    }
}

/* --- CRUD API (Updated to use Toast) --- */

async function editClass(id) {
    if (!id) {
        window.showToast('error', i18n.messages.invalidId);
        return;
    }

    try {
        document.body.style.cursor = 'wait'; // UX: hiện con trỏ loading
        const res = await AcademicService.getClassById(id);
        document.body.style.cursor = 'default';

        let classData = null;

        if (res && res.data && (res.data.class_id || res.data.id)) {
            classData = res.data;
        } else if (res && (res.class_id || res.id)) {
            classData = res;
        } else if (res && res.result) {
            classData = res.result;
        }

        if (classData) {
            openModal('edit', classData);
        } else {
            const msg = res?.message || '';
            window.showToast('error', `${i18n.messages.notFound} ${msg}`);
        }

    } catch (e) {
        document.body.style.cursor = 'default';
        console.error('Lỗi khi gọi editClass:', e);
        
        if (e.message.includes('404')) {
            window.showToast('error', i18n.messages.deleted);
            loadClasses();
        } else {
            window.showToast('error', i18n.messages.connectionError + e.message);
        }
    }
}

function deleteClass(id) {
    ConfirmModal.show(
        i18n.messages.deleteConfirm,
        async () => {
            try {
                const res = await AcademicService.deleteClass(id);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.deleteSuccess);
                    loadClasses();
                } else {
                    window.showToast('error', res?.message || i18n.messages.deleteFailed);
                }
            } catch (e) {
                window.showToast('error', i18n.messages.networkError + e.message);
            }
        },
        i18n.table.btnDelete, i18n.modal.editTitle // Using similar title logic
    );
}

function restoreClass(id) {
    ConfirmModal.show(
        i18n.messages.restoreConfirm,
        async () => {
            try {
                const res = await AcademicService.restoreClass(id);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.restoreSuccess);
                    loadClasses();
                } else {
                    window.showToast('error', res?.message || i18n.messages.restoreFailed);
                }
            } catch (e) {
                console.error('Restore error:', e);
                window.showToast('error', i18n.messages.networkError + e.message);
            }
        },
        'Khôi phục',
        'Khôi phục Lớp học'
    );
}

function viewStudents(classId, className) {
    const params = new URLSearchParams();
    params.set('classId', classId);
    params.set('className', className);
    window.location.href = `/assistant/course/semester/class/students?${params.toString()}`;
}

async function viewLecturers(classId, className) {
    try {
        const res = await AcademicService.getClassLecturers(classId);
        
        if (res && res.success) {
            const lecturersArray = res.data?.lecturers || [];
            openLecturerModal(classId, className, lecturersArray);
        } else {
            window.showToast('error', res?.message || i18n.messages.loadLecturersError);
        }
    } catch (e) {
        console.error('Error loading class lecturers:', e);
        window.showToast('error', i18n.messages.loadLecturersException + e.message);
    }
}

async function openLecturerModal(classId, className, lecturers) {
    const modal = document.getElementById('lecturerManagementModal');
    document.getElementById('lecturerModalTitle').textContent = formatString(i18n.table.manageLecturersTitle, className);
    document.getElementById('lecturer_class_id').value = classId;
    
    // Load available lecturers for dropdown (excluding already added ones)
    const availableLecturers = await AcademicService.getClassLecturers(classId, { available: 'true' });
    
    const lecturerSelect = document.getElementById('add_lecturer_id');
    if (!availableLecturers || !availableLecturers.data || availableLecturers.data.length === 0) {
        lecturerSelect.innerHTML = `<option value="">${i18n.modal.noLecturersFound}</option>`;
    } else {
        lecturerSelect.innerHTML = `<option value="">${i18n.modal.selectLecturer}</option>` +
            availableLecturers.data.map(l => 
                `<option value="${l.lecturer_id}">${Utils.escapeHtml(l.lecturer_code)} - ${Utils.escapeHtml(l.name)} (${Utils.escapeHtml(l.department_code || '')})</option>`
            ).join('');
    }
    
    // Render current lecturers
    renderLecturersList(lecturers);
    
    modal.style.display = 'flex';
}

function renderLecturersList(lecturers) {
    const tbody = document.getElementById('classLecturersBody');
    if (!lecturers || lecturers.length === 0) {
        tbody.innerHTML = `<tr><td colspan="5" class="text-center">${i18n.table.noLecturersList}</td></tr>`;
        return;
    }
    
    // Sort: active lecturers first, then deactivated
    const sorted = lecturers.sort((a, b) => {
        const aActive = a.is_active !== false ? 0 : 1;
        const bActive = b.is_active !== false ? 0 : 1;
        return aActive - bActive;
    });
    
    tbody.innerHTML = sorted.map((l, idx) => {
        const isActive = l.is_active !== false;
        const rowStyle = isActive ? '' : 'opacity: 0.6;';
        
        return `
        <tr style="${rowStyle}">
            <td class="text-center">${idx + 1}</td>
            <td><span class="code-badge">${Utils.escapeHtml(l.lecturer_code)}</span></td>
            <td class="fw-bold">${Utils.escapeHtml(l.name)}</td>
            <td class="text-center">
                ${l.is_primary 
                    ? `<span class="badge-success">${i18n.table.primaryLecturer}</span>` 
                    : `<span class="badge-secondary">${i18n.table.secondaryLecturer}</span>`}
            </td>
            <td class="text-center">
                ${isActive ? `
                    ${!l.is_primary ? `
                        <button class="btn-icon-sm btn-warning" onclick="classManager.makePrimaryLecturer(${l.user_id})" title="${i18n.table.btnMakePrimary}">
                            <i class="fa-solid fa-star"></i>
                        </button>
                    ` : ''}
                    <button class="btn-icon-sm btn-danger" onclick="classManager.removeLecturer(${l.user_id}, '${Utils.escapeHtml(l.name)}')" title="${i18n.table.btnDelete}">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                ` : `
                    <button class="btn-icon-sm btn-success" onclick="classManager.restoreLecturer(${l.user_id}, '${Utils.escapeHtml(l.name)}')" title="Khôi phục giảng viên">
                        <i class="fa-solid fa-rotate-left"></i>
                    </button>
                `}
            </td>
        </tr>
    `;
    }).join('');
}

async function handleAddLecturer(e) {
    e.preventDefault();
    const classId = parseInt(document.getElementById('lecturer_class_id').value);
    const lecturerId = parseInt(document.getElementById('add_lecturer_id').value);
    const isPrimary = document.getElementById('is_primary_lecturer').checked;
    
    if (!lecturerId) {
        window.showToast('warning', i18n.messages.selectLecturerWarning);
        return;
    }
    
    try {
        const res = await AcademicService.addLecturerToClass(classId, {
            lecturer_id: lecturerId,
            is_primary: isPrimary
        });
        
        if (res && res.success) {
            window.showToast('success', i18n.messages.addLecturerSuccess);
            // Reload lecturer list
            const lecturersRes = await AcademicService.getClassLecturers(classId);
            
            if (lecturersRes && lecturersRes.success) {
                const lecturersArray = lecturersRes.data?.lecturers || [];
                renderLecturersList(lecturersArray);
            }
            // Reset form
            document.getElementById('addLecturerForm').reset();
            // Reload main table
            loadClasses();
        } else {
            window.showToast('error', res?.message || i18n.messages.addLecturerFailed);
        }
    } catch (e) {
        console.error('Error adding lecturer:', e);
        window.showToast('error', i18n.messages.addLecturerError + e.message);
    }
}

async function removeLecturer(lecturerId, lecturerName) {
    const classId = parseInt(document.getElementById('lecturer_class_id').value);
    
    ConfirmModal.show(
        formatString(i18n.messages.deleteLecturerConfirm, lecturerName),
        async () => {
            try {
                const res = await AcademicService.removeLecturerFromClass(classId, lecturerId);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.deleteLecturerSuccess);
                    // Reload lecturer list
                    const lecturersRes = await AcademicService.getClassLecturers(classId);
                    if (lecturersRes.success) {
                        renderLecturersList(lecturersRes.data.lecturers || []);
                    }
                    loadClasses();
                } else {
                    window.showToast('error', res?.message || i18n.messages.deleteLecturerFailed);
                }
            } catch (e) {
                window.showToast('error', i18n.messages.deleteLecturerError + e.message);
            }
        },
        i18n.table.btnDelete
    );
}

async function restoreLecturer(lecturerId, lecturerName) {
    const classId = parseInt(document.getElementById('lecturer_class_id').value);
    
    ConfirmModal.show(
        formatString(i18n.messages.restoreLecturerConfirm, lecturerName),
        async () => {
            try {
                const res = await AcademicService.restoreLecturerToClass(classId, lecturerId);
                if (res && res.success) {
                    window.showToast('success', i18n.messages.restoreLecturerSuccess);
                    // Reload lecturer list
                    const lecturersRes = await AcademicService.getClassLecturers(classId);
                    if (lecturersRes.success) {
                        renderLecturersList(lecturersRes.data.lecturers || []);
                    }
                    loadClasses();
                } else {
                    window.showToast('error', res?.message || i18n.messages.restoreLecturerFailed);
                }
            } catch (e) {
                window.showToast('error', i18n.messages.restoreLecturerError + e.message);
            }
        },
        i18n.table.btnRestore
    );
}

async function makePrimaryLecturer(lecturerId) {
    const classId = parseInt(document.getElementById('lecturer_class_id').value);
    
    try {
        const res = await AcademicService.updateClassLecturer(classId, lecturerId, {
            is_primary: true
        });
        
        if (res && res.success) {
            window.showToast('success', i18n.messages.makePrimarySuccess);
            // Reload lecturer list
            const lecturersRes = await AcademicService.getClassLecturers(classId);
            if (lecturersRes.success) {
                renderLecturersList(lecturersRes.data.lecturers || []);
            }
            loadClasses();
        } else {
            window.showToast('error', res?.message || i18n.messages.updateFailed);
        }
    } catch (e) {
        window.showToast('error', i18n.messages.updateError + e.message);
    }
}

function closeLecturerModal() {
    document.getElementById('lecturerManagementModal').style.display = 'none';
}

/* --- EVENT LISTENERS & INIT --- */

function setupEventListeners() {
    document.getElementById('addClassBtn')?.addEventListener('click', () => openModal('add'));
    document.getElementById('searchClassBtn')?.addEventListener('click', () => { state.page = 1; loadClasses(); });
    document.getElementById('classSearch')?.addEventListener('keypress', (e) => { 
        if (e.key === 'Enter') { state.page = 1; loadClasses(); } 
    });
    
    document.getElementById('classStatusFilter')?.addEventListener('change', () => { state.page = 1; loadClasses(); });
    document.getElementById('lecturerFilter')?.addEventListener('change', () => { state.page = 1; loadClasses(); });
    
    document.getElementById('classForm')?.addEventListener('submit', handleFormSubmit);
    document.getElementById('addLecturerForm')?.addEventListener('submit', handleAddLecturer);

    window.addEventListener('click', (e) => {
        if (e.target.classList?.contains('modal-overlay')) {
            const id = e.target.id;
            if (id === 'classModal') closeModal('class');
            if (id === 'lecturerManagementModal') closeLecturerModal();
            if (id === 'confirmModal') closeConfirm();
        }
    });

    document.querySelectorAll('.close-modal-btn, .btn-cancel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.getAttribute('data-modal');
            if (modal) closeModal(modal === 'confirm' ? null : modal);
            if (modal === 'confirm') closeConfirm();
        });
    });
}

const PublicAPI = {
    edit: editClass,
    delete: deleteClass,
    restore: restoreClass,
    viewStudents,
    viewLecturers,
    removeLecturer,
    restoreLecturer,
    makePrimaryLecturer,
    goToPage: (page) => {
        if (page < 1) return;
        state.page = page;
        loadClasses();
    }
};

document.addEventListener('DOMContentLoaded', () => {
    window.classManager = PublicAPI;

    const urlParams = new URLSearchParams(window.location.search);
    state.courseId = urlParams.get('courseId');
    state.courseName = urlParams.get('courseName') || '';
    state.semesterId = urlParams.get('semesterId');
    state.semesterName = urlParams.get('semesterName') || '';

    if (state.courseId || state.semesterId) {
        const breadcrumb = document.querySelector('.breadcrumb-nav');
        if (breadcrumb) {
            let html = `<span class="breadcrumb-item"><i class="fa-solid fa-book"></i> ${i18n.breadcrumb.course}</span>`;
            if (state.courseName) {
                html += `<i class="fa-solid fa-chevron-right"></i><span class="breadcrumb-item"><i class="fa-solid fa-calendar-alt"></i> ${Utils.escapeHtml(state.courseName)}</span>`;
            }
            if (state.semesterName) {
                html += `<i class="fa-solid fa-chevron-right"></i><span class="breadcrumb-item active"><i class="fa-solid fa-chalkboard"></i> ${Utils.escapeHtml(state.semesterName)}</span>`;
            } else {
                html += `<i class="fa-solid fa-chevron-right"></i><span class="breadcrumb-item active">${i18n.breadcrumb.class}</span>`;
            }
            breadcrumb.innerHTML = html;
        }
    }

    setupEventListeners();
    loadLecturersForFilter();
    loadClasses();
});