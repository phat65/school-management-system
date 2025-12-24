document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('assistant-student-page');
  if (!root) return;

  // --- Constants & State ---
  const API_BASE = "/assistant/api/students";
  const state = {
    page: 1,
    limit: 10,
    search: "",
    major_code: "",
    totalPages: 1,
    editingId: null,
    majorsLoaded: false
  };

  // --- Elements ---
  const tbody = root.querySelector('#studentTableBody');
  const searchInput = root.querySelector('.search-keyword-input');
  const searchBtn = root.querySelector('.search-btn-main');
  const specializationSelect = root.querySelector('.specialization-select');
  const prevBtn = root.querySelector('#prevPage');
  const nextBtn = root.querySelector('#nextPage');
  const pageInfo = root.querySelector('#pageInfo');
  const totalAllEl = root.querySelector('[data-total="all"]');
  const createModalBtn = document.getElementById('openCreateModalBtn');

  // --- Helpers ---
  const notify = (type, msg) => {
    if (window.showToast) window.showToast(type, msg);
    else alert(type === 'error' ? `Lỗi: ${msg}` : msg);
  };

  const formatDate = (d) => {
    if (!d) return '-';
    const date = new Date(d);
    return isNaN(date.getTime()) ? d : date.toISOString().split('T')[0];
  };

  const normalizePhone = (raw) => {
    if (!raw) return raw;
    let s = raw.trim().replace(/\s+/g, '');
    if (s.startsWith('84')) s = '+' + s;
    return s;
  };

  // --- 1. DATA LOADING (READ) ---
  async function loadStudents() {
    try {
      if (tbody) tbody.innerHTML = '<tr><td colspan="12" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</td></tr>';

      const params = new URLSearchParams({
        page: state.page,
        limit: state.limit,
      });
      if (state.search) params.set("search", state.search);
      if (state.major_code) params.set("major_code", state.major_code);

      const res = await fetch(`${API_BASE}?${params.toString()}`, { credentials: "include" });
      if (!res.ok) throw new Error(`Lỗi tải dữ liệu (${res.status})`);
      const data = await res.json();
      
      const list = Array.isArray(data.data) ? data.data : [];
      state.page = data.current_page || 1;
      state.totalPages = data.total_pages || 1;
      
      renderTable(list);
      updatePagination();
      
      if (totalAllEl) totalAllEl.textContent = data.total_items || data.total || list.length;

    } catch (err) {
      console.error(err);
      notify('error', 'Không thể tải danh sách: ' + err.message);
      if(tbody) tbody.innerHTML = '<tr><td colspan="12" class="text-center text-red">Lỗi kết nối server</td></tr>';
    }
  }

  function renderTable(list) {
    if (!tbody) return;
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" class="text-center py-4 text-muted">Không tìm thấy dữ liệu</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((s, index) => {
      const stt = (state.page - 1) * state.limit + index + 1;
      const id = s.user_id || s.id;
      const status = (s.student?.student_status || '').toLowerCase();
      const isDeleted = s.is_deleted || false; // ← THÊM
      
      let badgeClass = 'status-inactive'; 
      let statusText = 'Ngừng hoạt động'; 

      if (isDeleted) {
        badgeClass = 'status-deleted';
        statusText = 'Đã xóa';
      } else if (status === 'active') {
        badgeClass = 'status-active';
        statusText = 'Hoạt động';
      } else if (status === 'suspended') {
        badgeClass = 'status-suspended';
        statusText = 'Đình chỉ';
      } else if (status === 'graduated') {
        badgeClass = 'status-graduated';
        statusText = 'Đã tốt nghiệp';
      }
      
      // ← SỬA PHẦN NÚT ACTION
      const actionButtons = isDeleted 
        ? `<button class="action-btn restore-btn" title="Khôi phục"><i class="fa-solid fa-trash-arrow-up"></i></button>`
        : `<button class="action-btn edit-btn" title="Sửa"><i class="fa-regular fa-pen-to-square"></i></button>
           <button class="action-btn delete-btn" title="Xóa"><i class="fa-solid fa-trash-can"></i></button>`;
      
      return `
        <tr data-id="${id}" ${isDeleted ? 'class="row-deleted"' : ''}>
          <td class="text-center">${stt}</td>
          <td class="fw-bold" style="color: #1d4ed8;">${s.full_name || '—'}</td>
          <td style="font-weight: 600;">${s.student?.student_code || '—'}</td>
          <td>${s.email || '—'}</td>
          <td>${formatDate(s.date_of_birth)}</td>
          <td>${s.gender || '—'}</td>
          <td>${s.phone || '—'}</td>
          <td>${s.student?.degree_type || '—'}</td>
          <td>${s.student?.admission_year || '—'}</td>
          <td>${s.student?.major_name || '—'}</td>
          <td class="text-center"><span class="status-badge ${badgeClass}">${statusText}</span></td>
          <td class="text-center">${actionButtons}</td>
        </tr>
      `;
    }).join('');
  }

  function updatePagination() {
    if (pageInfo) pageInfo.textContent = `Trang ${state.page} / ${state.totalPages}`;
    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = state.page >= state.totalPages;
  }

  // --- 2. COMMON LOGIC (MAJORS) ---
  async function loadMajors(selectElement) {
    if (selectElement.options.length > 1) return; // Đã load rồi

    const deptInput = document.getElementById('current-department-id');
    const departmentId = deptInput ? deptInput.value : null;
    if (!departmentId) return;

    try {
      const res = await fetch(`/assistant/api/department/${departmentId}/majors`, { credentials: 'include' });
      const json = await res.json();
      const list = json.data || [];
      
      selectElement.innerHTML = '<option value="">-- Chọn chuyên ngành --</option>';
      list.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.major_id;
        opt.textContent = `${m.major_code} — ${m.major_name}`;
        opt.dataset.degree = m.degree_type || '';
        selectElement.appendChild(opt);
      });
    } catch (err) {
      console.error("Lỗi load major:", err);
    }
  }

  function setupMajorChange(formId) {
    const form = document.getElementById(formId);
    const select = form.elements['major_name'];
    const degreeInput = form.elements['degree_type'];
    const hiddenId = form.elements['major_id']; // Chỉ form create có cái này

    if (select) {
        select.addEventListener('change', () => {
            const opt = select.selectedOptions[0];
            if (degreeInput) degreeInput.value = opt ? (opt.dataset.degree || '') : '';
            if (hiddenId) hiddenId.value = opt ? opt.value : '';
        });
    }
  }

  // --- 3. MODAL HANDLERS ---
  function openModal(id) { document.getElementById(id).style.display = 'flex'; }
  function closeModal(id) { document.getElementById(id).style.display = 'none'; }

  // --- 4. CREATE LOGIC ---
  if (createModalBtn) {
    createModalBtn.addEventListener('click', async () => {
        const form = document.getElementById('create-student-form');
        form.reset();
        await loadMajors(form.elements['major_name']);
        setupMajorChange('create-student-form');
        openModal('createStudentModal');
    });
  }

  const createForm = document.getElementById('create-student-form');
  if (createForm) {
    createForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = createForm.querySelector('.btn-save');
        const oldText = btn.innerHTML;
        btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Đang tạo...';
        btn.disabled = true;

        const fd = new FormData(createForm);
        const payload = {
            userData: {
                username: fd.get('username')?.trim(),
                password: fd.get('password')?.trim(),
                first_name: fd.get('first_name')?.trim(),
                last_name: fd.get('last_name')?.trim(),
                email: fd.get('email')?.trim(),
                phone: normalizePhone(fd.get('phone')),
                date_of_birth: fd.get('date_of_birth'),
                gender: fd.get('gender')
            },
            studentData: {
                student_code: fd.get('student_code')?.trim(),
                major_id: Number(fd.get('major_id') || fd.get('major_name')), // Fallback
                admission_year: Number(fd.get('admission_year')) || null,
                expected_graduation_year: Number(fd.get('expected_graduation_year')) || null,
                Duration_year: Number(fd.get('Duration_year')) || 4
            }
        };

        try {
            const res = await fetch(API_BASE, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });
            const result = await res.json();
            if (result.success) {
                notify('success', 'Tạo sinh viên thành công!');
                closeModal('createStudentModal');
                loadStudents();
            } else {
                notify('error', result.message || 'Tạo thất bại');
            }
        } catch (err) {
            console.error(err);
            notify('error', 'Lỗi kết nối');
        } finally {
            btn.disabled = false;
            btn.innerHTML = oldText;
        }
    });
  }

  // --- 5. EDIT LOGIC ---
  async function handleEdit(id) {
    state.editingId = id;
    const form = document.getElementById('edit-student-form');
    
    openModal('editStudentModal');
    
    form.reset();
    
    // Load options
    const majorSelect = form.elements['major_name'];
    await loadMajors(majorSelect);
    setupMajorChange('edit-student-form');

    const statusSelect = form.elements['student_status'];
    statusSelect.innerHTML = '';
    ['active', 'suspended', 'graduated'].forEach(st => {
        const opt = document.createElement('option');
        opt.value = st;
        opt.textContent = st === 'active' ? 'Hoạt động' : (st === 'suspended' ? 'Đình chỉ' : 'Tốt nghiệp');
        statusSelect.appendChild(opt);
    });

    // Fetch detail
    try {
        const res = await fetch(`${API_BASE}/${id}`, { credentials: 'include' });
        const json = await res.json();
        
        if (!json.success) throw new Error(json.message);

        const data = json.data;
        const stu = data.student || {};

        // Fill form
        const setVal = (name, val) => { 
          if (form.elements[name]) {
            form.elements[name].value = val || '';
          }
        };
        
        setVal('first_name', data.first_name);
        setVal('last_name', data.last_name);
        setVal('email', data.email);
        setVal('phone', data.phone);
        setVal('date_of_birth', data.date_of_birth ? data.date_of_birth.split('T')[0] : '');
        setVal('gender', (data.gender || '').toLowerCase());
        
        setVal('student_code', stu.student_code);
        setVal('major_name', stu.major_id);
        setVal('admission_year', stu.admission_year);
        setVal('expected_graduation_year', stu.expected_graduation_year);
        setVal('Duration_year', stu.Duration_year || 4);
        setVal('student_status', stu.student_status);

        // Update degree display
        const selectedOpt = majorSelect.querySelector(`option[value="${stu.major_id}"]`);
        if(selectedOpt && form.elements['degree_type']) {
            form.elements['degree_type'].value = selectedOpt.dataset.degree || '';
        }


    } catch (err) {
        console.error(err);
        notify('error', 'Không lấy được thông tin chi tiết');
        closeModal('editStudentModal');
    }
  }

  const editForm = document.getElementById('edit-student-form');
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = editForm.querySelector('.btn-save');
        const oldText = btn.innerHTML;
        btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i> Đang lưu...';
        btn.disabled = true;

        const fd = new FormData(editForm);
        const payload = {
            userData: {
                first_name: fd.get('first_name')?.trim(),
                last_name: fd.get('last_name')?.trim(),
                email: fd.get('email')?.trim(),
                phone: normalizePhone(fd.get('phone')),
                date_of_birth: fd.get('date_of_birth'),
                gender: fd.get('gender')
            },
            studentData: {
                student_code: fd.get('student_code')?.trim(),
                admission_year: Number(fd.get('admission_year')) || null,
                expected_graduation_year: Number(fd.get('expected_graduation_year')) || null,
                student_status: fd.get('student_status'),
                major_id: Number(fd.get('major_name'))
            }
        };

        try {
            const res = await fetch(`${API_BASE}/${state.editingId}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(payload)
            });
            const result = await res.json();
            if (result.success) {
                notify('success', 'Cập nhật thành công!');
                closeModal('editStudentModal');
                loadStudents();
            } else {
                notify('error', result.message || 'Cập nhật thất bại');
            }
        } catch (err) {
            console.error(err);
            notify('error', 'Lỗi kết nối');
        } finally {
            btn.disabled = false;
            btn.innerHTML = oldText;
        }
    });
  }

  // --- 6. DELETE LOGIC ---
  async function handleDelete(id) {
    if (!confirm("Bạn có chắc chắn muốn xóa sinh viên này?")) return;
    try {
        const res = await fetch(`${API_BASE}/${id}`, { 
            method: 'DELETE', 
            credentials: "include",
            headers: { "Content-Type": "application/json" }
        });
        const result = await res.json();
        if (result.success) {
            notify('success', 'Xóa thành công!');
            loadStudents();
        } else {
            notify('error', result.message || 'Xóa thất bại');
        }
    } catch (err) {
        notify('error', "Lỗi kết nối");
    }
  }

  // --- 7. RESTORE LOGIC --- ← THÊM MỚI
  async function handleRestore(id) {
    if (!confirm("Bạn có muốn khôi phục sinh viên này không?")) return;
    try {
        const res = await fetch(`/assistant/api/student/${id}/restore`, { 
            method: 'POST', 
            credentials: "include",
            headers: { "Content-Type": "application/json" }
        });
        const result = await res.json();
        if (result.success) {
            notify('success', 'Khôi phục thành công!');
            loadStudents();
        } else {
            notify('error', result.message || 'Khôi phục thất bại');
        }
    } catch (err) {
        notify('error', "Lỗi kết nối");
    }
  }

  // --- 8. EVENT LISTENERS --- ← SỬA SỐ
  if (tbody) {
    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest(".action-btn");
      if (!btn) return;
      const row = btn.closest("tr");
      const id = row.dataset.id;
      
      if (btn.classList.contains("edit-btn")) {
        handleEdit(id);
      } else if (btn.classList.contains("delete-btn")) {
        handleDelete(id);
      } else if (btn.classList.contains("restore-btn")) { // ← THÊM
        handleRestore(id);
      }
    });
  }

  // Close Modals
  document.querySelectorAll('.close-modal-btn, .btn-cancel').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const modalId = e.target.getAttribute('data-modal') + 'Modal'; // e.g. createStudentModal
        closeModal(modalId);
    });
  });

  // Click outside to close
  window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.style.display = 'none';
    }
  });

  // Search & Pagination
  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      state.page = 1;
      state.search = searchInput ? searchInput.value.trim() : "";
      state.major_code = specializationSelect ? specializationSelect.value : "";
      loadStudents();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => { if (e.key === "Enter") searchBtn.click(); });
  }
  if (prevBtn) prevBtn.onclick = () => { if (state.page > 1) { state.page--; loadStudents(); }};
  if (nextBtn) nextBtn.onclick = () => { if (state.page < state.totalPages) { state.page++; loadStudents(); }};

  // Init
  loadStudents();
});