(function() {

    let currentPage = 1;
    let totalPages = 1;
    let totalRecordsCount = 0;
    let departments = [];
    let currentMode = 'add';
    let currentLecturerId = null;
    const ITEMS_PER_PAGE = 20;

    document.addEventListener('DOMContentLoaded', async function() {
        try {
            await loadDepartments();
        } catch (e) {
            console.error("Lỗi tải khoa, nhưng vẫn tiếp tục tải danh sách GV:", e);
        }

        await loadLecturers(1);
        setupEventListeners();
    });

    function setupEventListeners() {
        const form = document.getElementById('lecturerForm');
        if (form) {
            form.addEventListener('submit', handleFormSubmit);
        }

        window.addEventListener('click', function(event) {
            const modal = document.getElementById('lecturerModal');
            if (event.target === modal) {
                closeModal();
            }
        });

        const searchInput = document.getElementById('searchInput');
        if (searchInput) {
            searchInput.addEventListener('keypress', function(e) {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    performSearch();
                }
            });
        }
    }

    async function loadDepartments() {
        try {
            const response = await fetch('/admin/api/departments?is_active=true'); 
            if (!response.ok) {
                console.warn('API Department trả về lỗi:', response.status);
                return;
            }
            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                console.warn("API không trả về JSON!");
                return;
            }

            const result = await response.json();
            if (result.success && result.data) {
                departments = result.data;
                populateDepartmentDropdowns();
            }
        } catch (error) {
            console.error('Error loading departments:', error);
        }
    }

    function populateDepartmentDropdowns() {
        const deptSelects = ['filterDepartment', 'department_id'];
        
        deptSelects.forEach(id => {
            const select = document.getElementById(id);
            if (!select) return;
            
            const currentValue = select.value;
            const options = departments.map(dept => 
                `<option value="${dept.department_id}">${escapeHtml(dept.department_name)}</option>`
            ).join('');
            
            if (id === 'filterDepartment') {
                select.innerHTML = '<option value="">Tất cả khoa</option>' + options;
            } else {
                select.innerHTML = '<option value="">-- Chọn khoa --</option>' + options;
            }
            
            if (currentValue) select.value = currentValue;
        });
    }

    async function loadLecturers(page) {
        if (typeof page === 'number') {
            currentPage = page;
        }
        
        const tbody = document.getElementById('lecturerTableBody');
        if (!tbody) return;
        
        tbody.innerHTML = '<tr><td colspan="12" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải dữ liệu...</td></tr>';
        
        try {
            const params = buildQueryParams();
            const url = `/admin/api/lecturers?${params}`;
            
            const response = await fetch(url);
            
            if (!response.ok) {
                throw new Error(`Lỗi HTTP: ${response.status}`);
            }

            const contentType = response.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                throw new Error("Server không trả về JSON (Có thể lỗi 404 hoặc 500 html)");
            }
            
            const result = await response.json();
            
            totalRecordsCount = result.total || 0;
            totalPages = result.total_pages || 1;
            
            renderTable(result.data || []);
            renderPagination();
            updateTableInfo();
            
        } catch (error) {
            console.error('Lỗi tải giảng viên:', error);
            tbody.innerHTML = `<tr><td colspan="12" class="text-center text-danger">Không thể tải dữ liệu: ${escapeHtml(error.message || String(error))}. <br>Vui lòng kiểm tra Console (F12).</td></tr>`;
        }
    }

    function buildQueryParams() {
        const search = document.getElementById('searchInput')?.value?.trim() || '';
        const departmentId = document.getElementById('filterDepartment')?.value || '';
        const isActive = document.getElementById('filterStatus')?.value || '';
        const academicRank = document.getElementById('filterRank')?.value || '';
        
        const params = new URLSearchParams();
        params.set('page', currentPage.toString());
        params.set('limit', ITEMS_PER_PAGE.toString());
        
        if (search) params.set('search', search);
        if (departmentId) params.set('department_id', departmentId);
        if (isActive) params.set('is_active', isActive);
        if (academicRank) params.set('academic_rank', academicRank);
        
        return params;
    }

    function getStatusBadge(isActive) {
        const active = (isActive === true || isActive === 'true' || isActive === 1 || isActive === '1');
        if (active) {
            return `<span class="status-badge status-active">Đang hoạt động</span>`;
        } else {
            return `<span class="status-badge status-inactive">Ngừng hoạt động</span>`;
        }
    }

    function renderTable(data) {
        const tbody = document.getElementById('lecturerTableBody');
        if (!tbody) return;
        
        if (!data || data.length === 0) {
            tbody.innerHTML = '<tr><td colspan="12" class="text-center">Không tìm thấy giảng viên nào</td></tr>';
            return;
        }
        
        tbody.innerHTML = data.map(item => {
            const lec = item.lecturer || {};
            const statusHtml = getStatusBadge(item.is_active);
            
            return `
                <tr>
                    <td class="fw-bold">${escapeHtml(item.full_name || (item.last_name + ' ' + item.first_name) || '')}</td>
                    <td><span class="code-badge">${escapeHtml(lec.lecturer_code || 'N/A')}</span></td>
                    <td>${escapeHtml(item.email || '')}</td>
                    <td>${formatDate(item.date_of_birth)}</td>
                    <td>${escapeHtml(item.gender === 'male' ? 'Nam' : (item.gender === 'female' ? 'Nữ' : item.gender))}</td>
                    <td>${escapeHtml(item.phone || '')}</td>
                    <td><span class="degree-badge">${escapeHtml(lec.degree || '')}</span></td>
                    <td>${escapeHtml(lec.academic_rank || '')}</td>
                    <td>${escapeHtml(lec.department_name || '')}</td>
                    <td>${statusHtml}</td>
                    <td>${escapeHtml(lec.office_room || '')}</td>
                    <td class="text-center">
                        <button type="button" class="btn-action btn-edit" title="Sửa"
                                onclick="window.editLecturer(${item.user_id})">
                            <i class="fa-solid fa-pen-to-square"></i>
                        </button>
                        <button type="button" class="btn-action btn-delete" title="Xóa"
                                onclick="window.deleteLecturer(${item.user_id})">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        }).join('');
    }

    function renderPagination() {
        const wrapper = document.getElementById('paginationWrapper');
        const controls = document.getElementById('paginationControls');
        
        if (!wrapper || !controls) return;
        
        if (totalPages <= 1) {
            wrapper.style.display = 'none';
            return;
        }
        
        wrapper.style.display = 'flex';
        
        let html = '';
        
        html += `<button type="button" class="page-btn" 
                        onclick="window.goToPage(${currentPage - 1})" 
                        ${currentPage === 1 ? 'disabled' : ''}>
                    <i class="fa-solid fa-chevron-left"></i>
                </button>`;
        
        const maxButtons = 5;
        let startPage = Math.max(1, currentPage - Math.floor(maxButtons / 2));
        let endPage = Math.min(totalPages, startPage + maxButtons - 1);
        
        if (endPage - startPage < maxButtons - 1) {
            startPage = Math.max(1, endPage - maxButtons + 1);
        }
        
        if (startPage > 1) {
            html += `<button type="button" class="page-btn" onclick="window.goToPage(1)">1</button>`;
            if (startPage > 2) html += `<span class="page-dots">...</span>`;
        }
        
        for (let i = startPage; i <= endPage; i++) {
            html += `<button type="button" class="page-btn ${i === currentPage ? 'active' : ''}" 
                            onclick="window.goToPage(${i})">${i}</button>`;
        }
        
        if (endPage < totalPages) {
            if (endPage < totalPages - 1) html += `<span class="page-dots">...</span>`;
            html += `<button type="button" class="page-btn" onclick="window.goToPage(${totalPages})">${totalPages}</button>`;
        }
        
        html += `<button type="button" class="page-btn" 
                        onclick="window.goToPage(${currentPage + 1})" 
                        ${currentPage === totalPages ? 'disabled' : ''}>
                    <i class="fa-solid fa-chevron-right"></i>
                </button>`;
        
        controls.innerHTML = html;
    }

    function goToPage(page) {
        if (page < 1 || page > totalPages) return;
        loadLecturers(page);
    }

    function updateTableInfo() {
        const start = totalRecordsCount > 0 ? (currentPage - 1) * ITEMS_PER_PAGE + 1 : 0;
        const end = Math.min(currentPage * ITEMS_PER_PAGE, totalRecordsCount);
        
        const totalRecordsEl = document.getElementById('totalRecords');
        const paginationInfoEl = document.getElementById('paginationInfo');
        
        if (totalRecordsEl) {
            totalRecordsEl.textContent = `Tổng: ${totalRecordsCount} giảng viên`;
        }
        
        if (paginationInfoEl) {
            paginationInfoEl.textContent = totalRecordsCount > 0 
                ? `Hiển thị ${start}-${end} của ${totalRecordsCount}` 
                : '';
        }
    }

    function performSearch() {
        loadLecturers(1);
    }

    function openLecturerModal(mode, data = null) {
        const modal = document.getElementById('lecturerModal');
        if (!modal) return;

        currentMode = mode;
        modal.style.display = 'flex';
        
        if (mode === 'edit' && data) {
            setupEditMode(data);
        } else {
            setupAddMode();
        }
    }

    async function editLecturer(userId) {
        try {
            const url = `/admin/api/lecturers/${userId}`;
            const response = await fetch(url);
            const result = await response.json();
            
            if (result.success && result.data) {
                openLecturerModal('edit', result.data);
            } else {
                alert('Không thể tải thông tin giảng viên');
            }
        } catch (error) {
            console.error('Error:', error);
            alert('Lỗi kết nối: ' + error.message);
        }
    }

    function setupEditMode(data) {
        currentLecturerId = data.user_id;
        
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) modalTitle.innerText = 'Cập nhật thông tin giảng viên';
        
        const inputId = document.getElementById('lecturerId');
        if (inputId) inputId.value = data.user_id;
        
        populateFormFields(data);
        
        const passwordInput = document.getElementById('password');
        const passwordRequired = document.getElementById('passwordRequired');
        if (passwordInput) {
            passwordInput.removeAttribute('required');
            passwordInput.placeholder = 'Để trống nếu không đổi mật khẩu';
        }
        if (passwordRequired) passwordRequired.style.display = 'none';
        
        const usernameInput = document.getElementById('username');
        if (usernameInput) usernameInput.readOnly = true;
    }

    function setupAddMode() {
        currentMode = 'add';
        currentLecturerId = null;
        
        const modalTitle = document.getElementById('modalTitle');
        if (modalTitle) modalTitle.innerText = 'Thêm mới giảng viên';
        
        const form = document.getElementById('lecturerForm');
        const inputId = document.getElementById('lecturerId');
        
        if (form) form.reset();
        if (inputId) inputId.value = '';
        
        const passwordInput = document.getElementById('password');
        const passwordRequired = document.getElementById('passwordRequired');
        if (passwordInput) {
            passwordInput.setAttribute('required', 'required');
            passwordInput.placeholder = 'Tối thiểu 8 ký tự';
        }
        if (passwordRequired) passwordRequired.style.display = 'inline';

        const usernameInput = document.getElementById('username');
        if (usernameInput) usernameInput.readOnly = false;
    }

    function populateFormFields(data) {
        const lec = data.lecturer || {};
        const fields = {
            'username': data.username,
            'first_name': data.first_name,
            'last_name': data.last_name,
            'email': data.email,
            'phone': data.phone,
            'date_of_birth': data.date_of_birth ? data.date_of_birth.split('T')[0] : '',
            'gender': data.gender,
            'address': data.address,
            'lecturer_code': lec.lecturer_code,
            'department_id': lec.department_id,
            'academic_rank': lec.academic_rank,
            'degree': lec.degree,
            'office_room': lec.office_room,
            'office_hours': lec.office_hours,
            'bio': lec.bio
        };
        
        for (let [id, value] of Object.entries(fields)) {
            const el = document.getElementById(id);
            if (el) el.value = value || '';
        }
    }

    function closeModal() {
        const modal = document.getElementById('lecturerModal');
        if (modal) modal.style.display = 'none';
    }

    async function handleFormSubmit(e) {
        e.preventDefault();
        
        const submitBtn = e.target.querySelector('button[type="submit"]');
        const originalText = submitBtn.innerHTML;
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Đang lưu...';

        try {
            const formData = new FormData(e.target);
            const requestData = buildRequestData(formData);

            const url = currentMode === 'add' 
                ? '/admin/api/lecturers'
                : `/admin/api/lecturers/${currentLecturerId}`;
            
            const method = currentMode === 'add' ? 'POST' : 'PUT';

            const response = await fetch(url, {
                method: method,
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(requestData)
            });

            const result = await response.json();

            if (response.ok && result.success) {
                closeModal();
                await loadLecturers(currentPage);
            } else {
                alert('Lỗi: ' + (result.message || 'Không thể thực hiện thao tác'));
            }
        } catch (error) {
            console.error('Submit error:', error);
            alert('Đã xảy ra lỗi hệ thống');
        } finally {
            submitBtn.disabled = false;
            submitBtn.innerHTML = originalText;
        }
    }

    function buildRequestData(formData) {
        const requestData = {
            userData: {
                username: formData.get('username'),
                email: formData.get('email'),
                first_name: formData.get('first_name'),
                last_name: formData.get('last_name'),
                date_of_birth: formData.get('date_of_birth') || null,
                gender: formData.get('gender') || null,
                phone: formData.get('phone') || null,
                address: formData.get('address') || null
            },
            lecturerData: {
                lecturer_code: formData.get('lecturer_code'),
                department_id: parseInt(formData.get('department_id')) || null,
                academic_rank: formData.get('academic_rank') || null,
                degree: formData.get('degree') || null,
                office_room: formData.get('office_room') || null,
                office_hours: formData.get('office_hours') || null,
                bio: formData.get('bio') || null
            }
        };

        const password = formData.get('password');
        if (password && password.trim()) {
            requestData.userData.password = password;
        }

        return requestData;
    }

    async function deleteLecturer(userId) {
        if (!confirm('Bạn có chắc chắn muốn xóa giảng viên này? Hành động này không thể hoàn tác.')) {
            return;
        }

        try {
            const url = `/admin/api/lecturers/${userId}`;
            const response = await fetch(url, { method: 'DELETE' });
            const result = await response.json();

            if (response.ok && result.success) {
                await loadLecturers(currentPage);
            } else {
                alert('Lỗi: ' + (result.message || 'Không thể xóa'));
            }
        } catch (error) {
            console.error('Delete error:', error);
            alert('Lỗi kết nối');
        }
    }

    function escapeHtml(text) {
        if (!text && text !== 0) return '';
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    function formatDate(dateString) {
        if (!dateString) return '';
        try {
            const date = new Date(dateString);
            return date.toLocaleDateString('vi-VN');
        } catch (e) {
            return dateString;
        }
    }

    window.loadLecturers = loadLecturers;
    window.goToPage = goToPage;
    window.openLecturerModal = openLecturerModal;
    window.closeModal = closeModal;
    window.editLecturer = editLecturer;
    window.deleteLecturer = deleteLecturer;
    window.performSearch = performSearch;

})();