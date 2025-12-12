window.staffManager = (function() {
    const state = {
        lecturer: { page: 1, limit: 10 },
        assistant: { page: 1, limit: 10 },
        departments: [],
        activeTab: 'lecturer'
    };

    const API = {
        lecturer: '/admin/api/lecturers',
        assistant: '/admin/api/assistants',
        department: '/admin/api/departments'
    };

    document.addEventListener('DOMContentLoaded', async () => {
        console.log('DOM loaded, initializing...');
        await loadDepartments();
        performSearch();
        setupEventListeners();
    });

    function setupEventListeners() {
        // Close modal when clicking overlay
        window.addEventListener('click', function(event) {
            if (event.target.classList.contains('modal-overlay')) {
                event.target.style.display = 'none';
            }
            // Close dropdown when clicking outside
            if (!event.target.closest('.dropdown-toggle') && !event.target.closest('.dropdown-menu')) {
                const dropdown = document.getElementById('addDropdown');
                if (dropdown) dropdown.style.display = 'none';
            }
        });

        // Search on Enter key and clear button handling
        const searchInput = document.getElementById('globalSearch');
        const clearBtn = document.getElementById('clearSearchBtn');
        const deptSelect = document.getElementById('globalDepartment');

        if (searchInput) {
            // Enter key (existing behavior)
            searchInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') performSearch();
            });

            // Show/hide clear button based on value
            const updateClearVisibility = () => {
                if (!clearBtn) return;
                clearBtn.style.display = (searchInput.value && searchInput.value.trim().length > 0) ? 'inline' : 'none';
            };

            // Show clear on input, hide when empty
            searchInput.addEventListener('input', updateClearVisibility);

            // Allow Esc to clear quickly
            searchInput.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                    if (searchInput.value) {
                        // clear only search input on Escape
                        searchInput.value = '';
                        updateClearVisibility();
                        performSearch();
                    }
                }
            });

            // Initialize visibility on load
            updateClearVisibility();
        }

        if (clearBtn) {
            clearBtn.addEventListener('click', (e) => {
                e.preventDefault();
                // Clear search and department filter (reset both)
                if (searchInput) searchInput.value = '';
                if (deptSelect) deptSelect.value = '';
                // Ensure UI of clear button updated
                if (searchInput) searchInput.dispatchEvent(new Event('input'));
                // Re-run search (performSearch resets pages)
                performSearch();
            });
        }

        // Form submit handlers (existing)
        const lecForm = document.getElementById('lecturerForm');
        const asstForm = document.getElementById('assistantForm');
        if (lecForm) lecForm.addEventListener('submit', (e) => handleFormSubmit(e, 'lecturer'));
        if (asstForm) asstForm.addEventListener('submit', (e) => handleFormSubmit(e, 'assistant'));
        
        console.log('Event listeners setup complete');
    }

    function toggleDropdown(event) {
        if (event) event.stopPropagation();
        const dropdown = document.getElementById('addDropdown');
        if (dropdown) {
            dropdown.style.display = (dropdown.style.display === 'block') ? 'none' : 'block';
            console.log('Dropdown toggled:', dropdown.style.display);
        }
    }

    function openModal(type, mode, id = null) {
        console.log(`Opening modal: type=${type}, mode=${mode}, id=${id}`);
        
        // Close dropdown
        const dropdown = document.getElementById('addDropdown');
        if (dropdown) dropdown.style.display = 'none';

        const modal = document.getElementById(`${type}Modal`);
        const form = document.getElementById(`${type}Form`);
        const prefix = type === 'lecturer' ? 'lec_' : 'asst_';

        if (!modal || !form) {
            console.error('Modal or form not found!');
            return;
        }

        // Reset form
        form.reset();
        modal.style.display = 'flex';
        form.dataset.mode = mode;
        form.dataset.id = id || '';

        const titleEl = document.getElementById(`${prefix}modalTitle`);
        const usernameInput = document.getElementById(`${prefix}username`);
        const passwordReq = document.getElementById(`${prefix}passwordRequired`);
        const passwordInput = document.getElementById(`${prefix}password`);

        if (mode === 'edit') {
            titleEl.textContent = `Cập nhật ${type === 'lecturer' ? 'Giảng viên' : 'Trợ lý'}`;
            usernameInput.readOnly = true;
            usernameInput.classList.add('bg-read-only');
            if(passwordReq) passwordReq.style.display = 'none';
            if(passwordInput) {
                passwordInput.removeAttribute('required');
                passwordInput.placeholder = 'Để trống nếu không đổi mật khẩu';
            }
            fetchDetail(type, id);
        } else {
            titleEl.textContent = `Thêm mới ${type === 'lecturer' ? 'Giảng viên' : 'Trợ lý'}`;
            usernameInput.readOnly = false;
            usernameInput.classList.remove('bg-read-only');
            if(passwordReq) passwordReq.style.display = 'inline';
            if(passwordInput) {
                passwordInput.setAttribute('required', 'required');
                passwordInput.placeholder = 'Tối thiểu 8 ký tự';
            }
        }
    }

    async function fetchDetail(type, id) {
        try {
            const res = await fetch(`${API[type]}/${id}`);
            const json = await res.json();
            if (json.success) {
                fillFormData(type, json.data);
            } else {
                alert('Không tìm thấy dữ liệu');
                closeModal(type);
            }
        } catch (e) {
            console.error('Fetch detail error:', e);
            alert('Lỗi tải thông tin');
            closeModal(type);
        }
    }

    // === DATA & RENDER ===
    async function loadDepartments() {
        try {
            const res = await fetch(`${API.department}?is_active=true`);
            const json = await res.json();
            if (json.success) {
                state.departments = json.data;
                const options = '<option value="">-- Chọn khoa --</option>' + 
                    state.departments.map(d => `<option value="${d.department_id}">${d.department_name}</option>`).join('');
                
                const globalDept = document.getElementById('globalDepartment');
                if(globalDept) globalDept.innerHTML = '<option value="">Tất cả khoa</option>' + 
                    state.departments.map(d => `<option value="${d.department_id}">${d.department_name}</option>`).join('');
                
                if(document.getElementById('lec_department_id')) document.getElementById('lec_department_id').innerHTML = options;
                if(document.getElementById('asst_department_id')) document.getElementById('asst_department_id').innerHTML = options;
                
                console.log('Departments loaded:', state.departments.length);
            }
        } catch (e) { 
            console.error('Load departments error:', e); 
        }
    }

    function performSearch() {
        state.lecturer.page = 1;
        state.assistant.page = 1;
        loadData('lecturer');
        loadData('assistant');
    }

    async function loadData(type) {
        const tbody = document.getElementById(`${type}TableBody`);
        if(!tbody) return;
        tbody.innerHTML = '<tr><td colspan="13" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</td></tr>';

        const params = new URLSearchParams({
            page: state[type].page,
            limit: state[type].limit,
            search: document.getElementById('globalSearch')?.value.trim() || '',
            department_id: document.getElementById('globalDepartment')?.value || ''
        });

        try {
            const res = await fetch(`${API[type]}?${params}`);
            const json = await res.json();
            if (json.data) {
                const countEl = document.getElementById(type === 'lecturer' ? 'totalLecturers' : 'totalAssistants');
                if(countEl) countEl.innerText = json.total || 0;
                
                if (type === 'lecturer') renderLecturers(json.data);
                else renderAssistants(json.data);
                
                renderPagination(type, json.total_pages, json.current_page);
            }
        } catch (e) {
            console.error('Load data error:', e);
            tbody.innerHTML = `<tr><td colspan="13" class="text-center text-red">Lỗi: ${e.message}</td></tr>`;
        }
    }

    function renderLecturers(data) {
        const tbody = document.getElementById('lecturerTableBody');
        if (!data.length) { 
            tbody.innerHTML = '<tr><td colspan="12" class="text-center">Không có dữ liệu</td></tr>'; 
            return; 
        }
        
        tbody.innerHTML = data.map(item => {
            const l = item.lecturer || {};
            return `
                <tr>
                    <td class="fw-bold" style="color: var(--primary-color)">${escapeHtml(item.full_name || item.name)}</td>
                    <td><span class="code-badge">${escapeHtml(l.lecturer_code) || '-'}</span></td>
                    <td>${escapeHtml(item.email) || '-'}</td>
                    <td>${escapeHtml(item.phone) || '-'}</td>
                    <td>${getGenderText(item.gender)}</td>
                    <td>${escapeHtml(l.department_name) || '-'}</td>
                    <td>${escapeHtml(l.academic_rank) || '-'}</td>
                    <td>${escapeHtml(l.degree) || '-'}</td>
                    <td>${escapeHtml(l.office_room) || '-'}</td>
                    <td>${escapeHtml(l.office_hours) || '-'}</td>
                    <td>${getStatusBadge(l.is_active)}</td>
                    <td class="text-center">
                        <div class="action-buttons">
                            <button type="button" class="btn-icon btn-edit" onclick="window.staffManager.openModal('lecturer', 'edit', ${item.user_id})" title="Chỉnh sửa">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                            <button type="button" class="btn-icon btn-delete" onclick="window.staffManager.deleteItem('lecturer', ${item.user_id})" title="Xóa">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>`;
        }).join('');
    }

    function renderAssistants(data) {
        const tbody = document.getElementById('assistantTableBody');
        if (!data.length) { 
            tbody.innerHTML = '<tr><td colspan="11" class="text-center">Không có dữ liệu</td></tr>'; 
            return; 
        }
        
        tbody.innerHTML = data.map(item => {
            const a = item.assistant || {};
            return `
                <tr>
                    <td class="fw-bold" style="color: var(--primary-color)">${escapeHtml(item.full_name || item.name)}</td>
                    <td><span class="code-badge">${escapeHtml(a.assistant_code) || '-'}</span></td>
                    <td>${escapeHtml(item.email) || '-'}</td>
                    <td>${escapeHtml(item.phone) || '-'}</td>
                    <td>${getGenderText(item.gender)}</td>
                    <td>${escapeHtml(a.department_name) || '-'}</td>
                    <td>${escapeHtml(a.academic_rank) || '-'}</td>
                    <td>${escapeHtml(a.degree) || '-'}</td>
                    <td>${escapeHtml(a.office_room) || '-'}</td>
                    <td>${escapeHtml(a.office_hours) || '-'}</td>
                    <td>${getStatusBadge(a.is_active)}</td>
                    <td class="text-center">
                        <div class="action-buttons">
                            <button type="button" class="btn-icon btn-edit" onclick="window.staffManager.openModal('assistant', 'edit', ${item.user_id})" title="Chỉnh sửa">
                                <i class="fa-solid fa-pen"></i>
                            </button>
                            <button type="button" class="btn-icon btn-delete" onclick="window.staffManager.deleteItem('assistant', ${item.user_id})" title="Xóa">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </td>
                </tr>`;
        }).join('');
    }

    // === FORM SUBMIT ===
    function fillFormData(type, data) {
        const prefix = type === 'lecturer' ? 'lec_' : 'asst_';
        
        // User fields
        const userFields = ['username', 'first_name', 'last_name', 'email', 'phone', 'address', 'gender'];
        userFields.forEach(field => {
            const el = document.getElementById(`${prefix}${field}`);
            if(el) el.value = data[field] || '';
        });
        
        // Date of birth
        if (data.date_of_birth) {
            const dobEl = document.getElementById(`${prefix}date_of_birth`);
            if(dobEl) dobEl.value = data.date_of_birth.split('T')[0];
        }
        
        // Is active
        const activeEl = document.getElementById(`${prefix}is_active`);
        if (activeEl) activeEl.value = data.is_active ? 'true' : 'false';

        // Specific fields (lecturer or assistant)
        const spec = type === 'lecturer' ? data.lecturer : data.assistant;
        if (spec) {
            // Common fields for both
            const commonFields = ['department_id', 'academic_rank', 'degree', 'office_room', 'office_hours', 'bio'];
            commonFields.forEach(field => {
                const el = document.getElementById(`${prefix}${field}`);
                if (el && spec[field] !== undefined) el.value = spec[field] || '';
            });
            
            // Code field
            const codeField = type === 'lecturer' ? 'lecturer_code' : 'assistant_code';
            const codeEl = document.getElementById(`${prefix}${codeField}`);
            if (codeEl && spec[codeField]) codeEl.value = spec[codeField];
            
            // Position (assistant only)
            if (type === 'assistant') {
                const posEl = document.getElementById(`${prefix}position`);
                if (posEl && spec.position) posEl.value = spec.position;
            }
            
            // is_active from spec
            const specActiveEl = document.getElementById(`${prefix}is_active`);
            if (specActiveEl && spec.is_active !== undefined) {
                specActiveEl.value = spec.is_active ? 'true' : 'false';
            }
        }
    }

    async function handleFormSubmit(e, type) {
        e.preventDefault();
        const form = e.target;
        const btn = form.querySelector('.btn-save');
        const oldText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Xử lý...';
        btn.disabled = true;

        const mode = form.dataset.mode;
        
        try {
            const formData = new FormData(form);
            const body = buildRequestData(formData, type);

            // Validate password for new records
            if(mode === 'add' && !body.userData.password) {
                throw new Error("Mật khẩu là bắt buộc khi tạo mới");
            }

            const url = mode === 'add' ? API[type] : `${API[type]}/${form.dataset.id}`;
            const method = mode === 'add' ? 'POST' : 'PUT';

            console.log('Submitting:', { url, method, body });

            const res = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            
            const json = await res.json();
            console.log('Response:', json);

            if (res.ok && json.success) {
                closeModal(type);
                loadData(type);
                alert('Thành công!');
            } else {
                alert(json.message || 'Lỗi xử lý dữ liệu');
            }
        } catch (e) { 
            console.error('Submit error:', e);
            alert(e.message); 
        } 
        finally {
            btn.innerHTML = oldText;
            btn.disabled = false;
        }
    }

    function buildRequestData(formData, type) {
        // User data (common for both)
        const userData = {
            username: formData.get('username'),
            email: formData.get('email'),
            first_name: formData.get('first_name'),
            last_name: formData.get('last_name'),
            phone: formData.get('phone') || null,
            address: formData.get('address') || null,
            gender: formData.get('gender') || 'male',
            date_of_birth: formData.get('date_of_birth') || null,
            is_active: formData.get('is_active') === 'true'
        };
        
        // Password (optional for update)
        const pwd = formData.get('password');
        if (pwd && pwd.trim() !== '') {
            userData.password = pwd.trim();
        }

        if (type === 'lecturer') {
            return {
                userData,
                lecturerData: {
                    lecturer_code: formData.get('lecturer_code'),
                    department_id: parseInt(formData.get('department_id')) || null,
                    academic_rank: formData.get('academic_rank') || null,
                    degree: formData.get('degree') || null,
                    office_room: formData.get('office_room') || null,
                    office_hours: formData.get('office_hours') || null,
                    bio: formData.get('bio') || null,
                    is_active: formData.get('is_active') === 'true'
                }
            };
        } else {
            return {
                userData,
                assistantData: {
                    assistant_code: formData.get('assistant_code'),
                    department_id: parseInt(formData.get('department_id')) || null,
                    academic_rank: formData.get('academic_rank') || null,
                    degree: formData.get('degree') || null,
                    office_room: formData.get('office_room') || null,
                    office_hours: formData.get('office_hours') || null,
                    bio: formData.get('bio') || null,
                    is_active: formData.get('is_active') === 'true'
                }
            };
        }
    }

    // === UTILS ===
    function deleteItem(type, id) {
        if(!confirm('Bạn có chắc chắn muốn xóa?')) return;
        
        fetch(`${API[type]}/${id}`, { method: 'DELETE' })
            .then(res => {
                if(res.ok) {
                    loadData(type);
                    alert('Đã xóa thành công');
                } else {
                    alert('Lỗi khi xóa');
                }
            })
            .catch(() => alert('Lỗi mạng'));
    }

    function closeModal(type) { 
        const modal = document.getElementById(`${type}Modal`);
        if(modal) modal.style.display = 'none';
    }
    
    function escapeHtml(text) { 
        if (!text) return ''; 
        return String(text).replace(/[&<>"']/g, m => ({
            '&':'&amp;',
            '<':'&lt;',
            '>':'&gt;',
            '"':'&quot;',
            '\'':'&#039;'
        }[m]));
    }
    
    function getStatusBadge(isActive) { 
        return isActive 
            ? '<span class="status-badge status-active">Hoạt động</span>' 
            : '<span class="status-badge status-inactive">Ngừng</span>'; 
    }
    
    function getGenderText(gender) { 
        return gender === 'male' ? 'Nam' : (gender === 'female' ? 'Nữ' : 'Khác'); 
    }
    
    function renderPagination(type, totalPages, currentPage) {
        const div = document.getElementById(`pagination-${type}`);
        if(!div) return;
        if(totalPages <= 1) { div.innerHTML=''; return; }
        
        let html = '<div class="pagination-controls">';
        html += `<button class="page-btn" ${currentPage === 1 ? 'disabled' : ''} onclick="window.staffManager.goTo('${type}',${currentPage - 1})">
                    <i class="fa-solid fa-chevron-left"></i>
                </button>`;
        html += `<span class="page-info">Trang ${currentPage} / ${totalPages}</span>`;
        html += `<button class="page-btn" ${currentPage === totalPages ? 'disabled' : ''} onclick="window.staffManager.goTo('${type}',${currentPage + 1})">
                    <i class="fa-solid fa-chevron-right"></i>
                </button>`;
        html += '</div>';
        div.innerHTML = html;
    }
    
    function goTo(type, page) {
        if(page < 1) return;
        state[type].page = page;
        loadData(type);
    }
    
    function switchTab(type) {
        state.activeTab = type;
        document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
        
        const btns = document.querySelectorAll('.tab-btn');
        if(type === 'lecturer') btns[0].classList.add('active'); 
        else btns[1].classList.add('active');
        
        document.getElementById('tab-lecturer').style.display = type === 'lecturer' ? 'block' : 'none';
        document.getElementById('tab-assistant').style.display = type === 'assistant' ? 'block' : 'none';
    }

    console.log('=== STAFF MANAGER LOADED SUCCESSFULLY ===');
    
    return { 
        toggleDropdown, 
        switchTab, 
        performSearch, 
        openModal, 
        closeModal, 
        deleteItem, 
        goTo 
    };
})();

console.log('Staff manager exported:', window.staffManager);