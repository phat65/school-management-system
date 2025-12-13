import { DepartmentService } from './api.service.js';
import { DepartmentUI } from './ui.renderer.js';
import * as Utils from './utils.js';

const state = {
    department: { page: 1, limit: 8 },
    major: { page: 1, limit: 8 },
    selectedDepartmentId: null,
    selectedDepartmentName: null,
    editingId: null,
    deleteCallback: null
};

// === DATA LOADING ===
async function loadDepartments() {
    Utils.showLoading('departmentTableBody');
    try {
        const params = {
            page: state.department.page,
            limit: state.department.limit,
            search: document.getElementById('departmentSearch')?.value.trim() || '',
            is_active: document.getElementById('departmentStatusFilter')?.value || ''
        };
        // Clean empty params
        if (params.is_active === '') delete params.is_active;

        const res = await DepartmentService.getDepartments(params);

        if (res.success !== false && res.data) {
            document.getElementById('totalDepartments').textContent = res.total || 0;
            document.getElementById('departmentTableBody').innerHTML = DepartmentUI.renderDepartmentsTable(res.data);
            document.getElementById('pagination-department').innerHTML = DepartmentUI.renderPagination('department', res.total_pages, res.current_page);
        } else {
            document.getElementById('departmentTableBody').innerHTML = '<tr><td colspan="10" class="text-center">Không có dữ liệu</td></tr>';
        }
    } catch (error) {
        console.error(error);
        Utils.showError('departmentTableBody', error.message);
    }
}

async function loadMajors() {
    if (!state.selectedDepartmentId) return;
    Utils.showLoading('majorTableBody', 8);

    try {
        const params = {
            page: state.major.page,
            limit: state.major.limit,
            department_id: state.selectedDepartmentId,
            is_active: document.getElementById('majorStatusFilter')?.value || '',
            degree_type: document.getElementById('majorDegreeFilter')?.value || ''
        };
        if (params.is_active === '') delete params.is_active;
        if (params.degree_type === '') delete params.degree_type;

        const res = await DepartmentService.getMajors(params);

        if (res.success !== false && res.data) {
            document.getElementById('totalMajors').textContent = res.total || 0;
            document.getElementById('majorTableBody').innerHTML = DepartmentUI.renderMajorsTable(res.data);
            document.getElementById('pagination-major').innerHTML = DepartmentUI.renderPagination('major', res.total_pages, res.current_page);
        } else {
            document.getElementById('majorTableBody').innerHTML = '<tr><td colspan="8" class="text-center">Không có dữ liệu</td></tr>';
        }
    } catch (error) {
        console.error(error);
        Utils.showError('majorTableBody', error.message, 8);
    }
}

// === TABS & SELECTION ===
function selectDepartment(deptId, deptName) {
    state.selectedDepartmentId = deptId;
    state.selectedDepartmentName = deptName;
    state.major.page = 1;

    document.getElementById('selectedDepartmentName').textContent = deptName;
    
    // Toggle UI
    document.getElementById('majorTab').style.display = 'block';
    
    document.getElementById('departmentTab').classList.remove('active');
    document.getElementById('majorTab').classList.add('active');
    
    document.getElementById('tab-department').style.display = 'none';
    document.getElementById('tab-major').style.display = 'block';

    loadMajors();
}

function backToDepartments() {
    state.selectedDepartmentId = null;
    state.selectedDepartmentName = null;

    document.getElementById('majorTab').style.display = 'none';
    
    document.getElementById('majorTab').classList.remove('active');
    document.getElementById('departmentTab').classList.add('active');
    
    document.getElementById('tab-department').style.display = 'block';
    document.getElementById('tab-major').style.display = 'none';
    
    document.getElementById('majorTableBody').innerHTML = '<tr><td colspan="8" class="text-center">Chọn khoa để xem chuyên ngành</td></tr>';
}

function switchToDepartmentTab() {
    if (state.selectedDepartmentId) backToDepartments();
}

// === MODALS ===
async function openModal(type, mode, data = null) {
    const modal = document.getElementById(`${type}Modal`);
    const form = document.getElementById(`${type}Form`);
    const title = document.getElementById(`${type}ModalTitle`);

    if (!modal || !form) return;

    form.reset();
    state.editingId = data ? (type === 'department' ? data.department_id : data.major_id) : null;

    if (type === 'department') {
        title.textContent = mode === 'edit' ? 'Cập nhật Khoa' : 'Thêm Khoa';
        // Load lecturer dropdown
        const lecRes = await DepartmentService.getLecturersForSelect();
        if(lecRes.data) {
            document.getElementById('head_lecturer_id').innerHTML = DepartmentUI.renderLecturerOptions(lecRes.data);
        }
    } else {
        title.textContent = mode === 'edit' ? 'Cập nhật Chuyên ngành' : 'Thêm Chuyên ngành';
    }

    if (data) {
        DepartmentUI.fillForm(type, data);
    }

    modal.style.display = 'flex';
}

function closeModal(type) {
    const modal = document.getElementById(`${type}Modal`);
    if (modal) modal.style.display = 'none';
    state.editingId = null;
    state.deleteCallback = null;
}

// === EDIT / DELETE HANDLERS ===
async function editDepartment(deptId) {
    try {
        const res = await DepartmentService.getDepartmentById(deptId);
        if (res.success && res.data) {
            openModal('department', 'edit', res.data);
        }
    } catch (e) { alert('Lỗi tải dữ liệu: ' + e.message); }
}

async function editMajor(majorId) {
    try {
        const res = await DepartmentService.getMajorById(majorId);
        if (res.success && res.data) {
            openModal('major', 'edit', res.data);
        }
    } catch (e) { alert('Lỗi tải dữ liệu: ' + e.message); }
}

function showConfirm(message, callback) {
    document.getElementById('confirmMessage').textContent = message;
    state.deleteCallback = callback;
    document.getElementById('confirmModal').style.display = 'flex';
}

function deleteDepartment(deptId) {
    showConfirm('Bạn có chắc chắn muốn xóa khoa này?', async () => {
        try {
            const res = await DepartmentService.deleteDepartment(deptId);
            if (res.success) {
                alert('Đã xóa thành công');
                loadDepartments();
                if (state.selectedDepartmentId === deptId) backToDepartments();
            } else {
                alert(res.message || 'Lỗi khi xóa');
            }
        } catch (e) { alert('Lỗi mạng: ' + e.message); }
        closeModal('confirm');
    });
}

function deleteMajor(majorId) {
    showConfirm('Bạn có chắc chắn muốn xóa chuyên ngành này?', async () => {
        try {
            const res = await DepartmentService.deleteMajor(majorId);
            if (res.success) {
                alert('Đã xóa thành công');
                loadMajors();
            } else {
                alert(res.message || 'Lỗi khi xóa');
            }
        } catch (e) { alert('Lỗi mạng: ' + e.message); }
        closeModal('confirm');
    });
}

// === FORM SUBMIT ===
async function handleFormSubmit(e, type) {
    e.preventDefault();
    const form = e.target;
    const btn = form.querySelector('.btn-save');
    const oldText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Xử lý...';
    btn.disabled = true;

    try {
        const formData = new FormData(form);
        let body;

        if (type === 'department') {
            body = {
                department_code: formData.get('department_code'),
                department_name: formData.get('department_name'),
                description: formData.get('description') || null,
                phone: formData.get('phone') || null,
                email: formData.get('email') || null,
                location: formData.get('location') || null,
                head_lecturer_id: formData.get('head_lecturer_id') ? parseInt(formData.get('head_lecturer_id')) : null,
                is_active: formData.get('is_active') === 'true'
            };
        } else {
            body = {
                major_code: formData.get('major_code'),
                major_name: formData.get('major_name'),
                degree_type: formData.get('degree_type'),
                required_credits: parseInt(formData.get('required_credits')) || 0,
                duration_years: parseFloat(formData.get('duration_years')) || 0,
                description: formData.get('description') || null,
                is_active: formData.get('is_active') === 'true',
                department_id: state.selectedDepartmentId
            };
        }

        let res;
        if (state.editingId) {
            res = type === 'department' 
                ? await DepartmentService.updateDepartment(state.editingId, body)
                : await DepartmentService.updateMajor(state.editingId, body);
        } else {
            res = type === 'department'
                ? await DepartmentService.createDepartment(body)
                : await DepartmentService.createMajor(body);
        }

        if (res.success) {
            alert('Thành công!');
            closeModal(type);
            if (type === 'department') loadDepartments();
            else loadMajors();
        } else {
            alert(res.message || 'Lỗi xử lý');
        }
    } catch (e) {
        alert('Lỗi: ' + e.message);
    } finally {
        btn.innerHTML = oldText;
        btn.disabled = false;
    }
}

// === PUBLIC API (Export to window) ===
const PublicAPI = {
    selectDepartment,
    editDepartment,
    deleteDepartment,
    editMajor,
    deleteMajor,
    goTo: (type, page) => {
        if (page < 1) return;
        state[type].page = page;
        if (type === 'department') loadDepartments();
        else loadMajors();
    },
    // Các hàm phụ trợ gọi từ UI
    openModal,
    closeModal,
    switchTab: switchToDepartmentTab,
    backToDepartments,
    performDepartmentSearch: () => {
        state.department.page = 1;
        loadDepartments();
    }
};

// === INITIALIZATION ===
document.addEventListener('DOMContentLoaded', () => {
    window.departmentManager = PublicAPI;
    
    // Load init data
    loadDepartments();
    
    // Setup Listeners
    setupEventListeners();
});

function setupEventListeners() {
    // Dept Events
    document.getElementById('addDepartmentBtn')?.addEventListener('click', () => openModal('department', 'add'));
    document.getElementById('searchDepartmentBtn')?.addEventListener('click', PublicAPI.performDepartmentSearch);
    document.getElementById('departmentSearch')?.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') PublicAPI.performDepartmentSearch();
    });
    document.getElementById('departmentStatusFilter')?.addEventListener('change', PublicAPI.performDepartmentSearch);
    
    // Tab switching
    document.getElementById('departmentTab')?.addEventListener('click', switchToDepartmentTab);
    
    // Major Events
    document.getElementById('addMajorBtn')?.addEventListener('click', () => openModal('major', 'add'));
    document.getElementById('backToDepartmentBtn')?.addEventListener('click', backToDepartments);
    document.getElementById('majorStatusFilter')?.addEventListener('change', () => {
        if (state.selectedDepartmentId) { state.major.page = 1; loadMajors(); }
    });
    document.getElementById('majorDegreeFilter')?.addEventListener('change', () => {
        if (state.selectedDepartmentId) { state.major.page = 1; loadMajors(); }
    });

    // Forms
    document.getElementById('departmentForm')?.addEventListener('submit', (e) => handleFormSubmit(e, 'department'));
    document.getElementById('majorForm')?.addEventListener('submit', (e) => handleFormSubmit(e, 'major'));

    // Modals
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-overlay')) {
            const id = e.target.id.replace('Modal', '');
            if(id === 'confirm') closeModal('confirm');
            else closeModal(id);
        }
    });
    
    document.querySelectorAll('.close-modal-btn, .btn-cancel').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const modal = e.target.getAttribute('data-modal');
            if (modal) closeModal(modal);
        });
    });

    // Confirm Delete
    document.getElementById('confirmDeleteBtn')?.addEventListener('click', () => {
        if (state.deleteCallback) state.deleteCallback();
    });
}