document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('assistant-student-page');
  if (!root) return;

  function getI18nText(category, key, defaultText) {
    if (window.i18nData && 
        window.i18nData.studentManager && 
        window.i18nData.studentManager[category] && 
        window.i18nData.studentManager[category][key]) {
        return window.i18nData.studentManager[category][key];
    }
    return defaultText;
  }

  const API_BASE = "/assistant/api/students";
  const state = {
    page: 1,
    limit: 10,
    search: "",
    major_code: "",
    student_status: "",
    totalPages: 1,
    editingId: null,
    majorsLoaded: false
  };

  const tbody = root.querySelector('#studentTableBody');
  const searchInput = root.querySelector('.search-keyword-input');
  const searchBtn = root.querySelector('.search-btn-main');
  const specializationSelect = root.querySelector('.specialization-select');
  const statusSelect = root.querySelector('.status-select');
  const prevBtn = root.querySelector('#prevPage');
  const nextBtn = root.querySelector('#nextPage');
  const pageInfo = root.querySelector('#pageInfo');
  const totalAllEl = root.querySelector('[data-total="all"]');
  const createModalBtn = document.getElementById('openCreateModalBtn');

  const notify = (type, msg) => {
    if (window.showToast) window.showToast(type, msg);
    else alert(type === 'error' ? `${getI18nText('messages', 'errorPrefix', 'Error')}: ${msg}` : msg);
  };

  const formatDate = (d) => {
    if (!d) return '-';
    const date = new Date(d);
    return isNaN(date.getTime()) ? d : date.toISOString().split('T')[0];
  };

  const escapeHtml = (str) => {
    if (!str) return '';
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  };

  const normalizePhone = (raw) => {
    if (!raw) return raw;
    let s = raw.trim().replace(/\s+/g, '');
    if (s.startsWith('84')) s = '+' + s;
    return s;
  };

  async function loadStudents() {
    try {
      const loadingText = getI18nText('table', 'loading', 'Loading...');
      if (tbody) tbody.innerHTML = `<tr><td colspan="11" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin"></i> ${loadingText}</td></tr>`;

      const params = new URLSearchParams({
        page: state.page,
        limit: state.limit,
      });
      if (state.search) params.set("search", state.search);
      if (state.major_code) params.set("major_code", state.major_code);
      if (state.student_status) {
        // Send student_status param for backend filtering
        params.set("student_status", state.student_status);
        // For inactive status, include deleted students
        params.set("show_deleted", state.student_status === "inactive" ? "true" : "false");
      }

      const res = await fetch(`${API_BASE}?${params.toString()}`, { credentials: "include" });
      const loadErrorText = getI18nText('messages', 'loadError', 'Error loading data');
      if (!res.ok) throw new Error(`${loadErrorText} (${res.status})`);
      const data = await res.json();
      
      const list = Array.isArray(data.data) ? data.data : [];
      state.page = data.current_page || 1;
      state.totalPages = data.total_pages || 1;
      
      renderTable(list);
      updatePagination();
      
      if (totalAllEl) totalAllEl.textContent = data.total_items || data.total || list.length;

    } catch (err) {
      console.error(err);
      const loadListErrorText = getI18nText('messages', 'loadListError', 'Cannot load list');
      notify('error', `${loadListErrorText}: ${err.message}`);
      
      const connErrorText = getI18nText('messages', 'connectionError', 'Connection error');
      if(tbody) tbody.innerHTML = `<tr><td colspan="12" class="text-center text-red">${connErrorText}</td></tr>`;
    }
  }

  function renderTable(list) {
    if (!tbody) return;
    if (list.length === 0) {
      const noDataText = getI18nText('table', 'noData', 'No data found');
      tbody.innerHTML = `<tr><td colspan="11" class="text-center py-4 text-muted">${noDataText}</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((s, index) => {
      const stt = (state.page - 1) * state.limit + index + 1;
      const id = s.student?.id || s.user_id || s.id;
      const status = (s.student?.student_status || '').toLowerCase();
      const isDeleted = s.is_deleted || false;
      
      let badgeClass = 'status-inactive'; 
      let statusText = getI18nText('status', 'inactive', 'Inactive'); 

      // Deleted students are treated as inactive
      if (isDeleted) {
        badgeClass = 'status-inactive';
        statusText = getI18nText('status', 'inactive', 'Inactive');
      } else if (status === 'active') {
        badgeClass = 'status-active';
        statusText = getI18nText('status', 'active', 'Active');
      } else if (status === 'suspended') {
        badgeClass = 'status-suspended';
        statusText = getI18nText('status', 'suspended', 'Suspended');
      } else if (status === 'graduated') {
        badgeClass = 'status-graduated';
        statusText = getI18nText('status', 'graduated', 'Graduated');
      }
      
      const rowClass = isDeleted ? 'row-deleted' : '';
      const opacity = isDeleted ? 'opacity: 0.5;' : '';
      
      let actionButtons;
      if (isDeleted) {
          actionButtons = `<button class="action-btn restore-btn" title="${getI18nText('table', 'btnRestore', 'Restore')}"><i class="fa-solid fa-trash-arrow-up"></i></button>`;
      } else {
          actionButtons = `
             <button class="action-btn edit-btn" title="${getI18nText('table', 'btnEdit', 'Edit')}"><i class="fa-regular fa-pen-to-square"></i></button>
             <button class="action-btn delete-btn" title="${getI18nText('table', 'btnDelete', 'Delete')}"><i class="fa-solid fa-trash-can"></i></button>
          `;
      }
      
      return `
        <tr data-id="${id}" class="${rowClass}" style="${opacity}">
          <td class="text-center">${stt}</td>
          <td class="fw-bold" style="color: #1d4ed8;">${s.full_name || '—'}</td>
          <td style="font-weight: 600;">${s.student?.student_code || '—'}</td>
          <td>
            ${s.phone ? `<div class="contact-info"><i class="fa-solid fa-phone"></i>&nbsp;${escapeHtml(s.phone)}</div>` : ''}
            ${s.email ? `<div class="contact-info"><i class="fa-solid fa-envelope"></i>&nbsp;${escapeHtml(s.email)}</div>` : ''}
            ${!s.phone && !s.email ? '-' : ''}
          </td>
          <td>${formatDate(s.date_of_birth)}</td>
          <td>${s.gender || '—'}</td>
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
    const pageText = getI18nText('pagination', 'page', 'Page');
    if (pageInfo) pageInfo.textContent = `${pageText} ${state.page} / ${state.totalPages}`;
    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = state.page >= state.totalPages;
  }

  async function loadMajorsForFilter() {
    const deptInput = document.getElementById('current-department-id');
    const departmentId = deptInput ? deptInput.value : null;
    if (!departmentId || !specializationSelect) return;

    try {
      const res = await fetch(`/assistant/api/department/${departmentId}/majors?limit=1000`, { credentials: 'include' });
      const json = await res.json();
      const list = json.data || [];
      
      const selectDefault = getI18nText('form', 'selectMajorDefault', '-- Chọn chuyên ngành --');
      specializationSelect.innerHTML = `<option value="">${selectDefault}</option>`;
      
      list.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.major_code;
        opt.textContent = `${m.major_code} — ${m.major_name}`;
        specializationSelect.appendChild(opt);
      });
    } catch (err) {
      console.error("Error loading majors for filter:", err);
    }
  }

  async function loadMajors(selectElement) {
    if (selectElement.options.length > 1) return; 

    const deptInput = document.getElementById('current-department-id');
    const departmentId = deptInput ? deptInput.value : null;
    if (!departmentId) return;

    try {
      const res = await fetch(`/assistant/api/department/${departmentId}/majors?limit=1000`, { credentials: 'include' });
      const json = await res.json();
      const list = json.data || [];
      
      const selectDefault = getI18nText('form', 'selectMajorDefault', '-- Select Major --');
      selectElement.innerHTML = `<option value="">${selectDefault}</option>`;
      
      list.forEach(m => {
        const opt = document.createElement('option');
        opt.value = m.major_id;
        opt.textContent = `${m.major_code} — ${m.major_name}`;
        opt.dataset.degree = m.degree_type || '';
        opt.dataset.duration = m.duration_years || 4;
        selectElement.appendChild(opt);
      });
    } catch (err) {
      console.error("Error loading majors:", err);
    }
  }

  function setupMajorChange(formId) {
    const form = document.getElementById(formId);
    const select = form.elements['major_name'];
    const degreeInput = form.elements['degree_type'];
    const durationInput = form.elements['Duration_year'];
    const hiddenId = form.elements['major_id']; 

    if (select) {
        select.addEventListener('change', () => {
            const opt = select.selectedOptions[0];
            if (degreeInput) degreeInput.value = opt ? (opt.dataset.degree || '') : '';
            if (durationInput && opt) {
                const duration = opt.dataset.duration || 4;
                durationInput.value = duration;
                // Sync to hidden input for form submission
                const durationHidden = form.elements['Duration_year_hidden'];
                if (durationHidden) durationHidden.value = duration;
                // Auto-calculate graduation year if needed
                const admissionYearInput = form.elements['admission_year'];
                if (admissionYearInput && admissionYearInput.value) {
                    const expectedGradInput = form.elements['expected_graduation_year'];
                    if (expectedGradInput) {
                        const admYear = Number(admissionYearInput.value);
                        const duration = Number(opt.dataset.duration) || 4;
                        expectedGradInput.value = admYear + duration;
                    }
                }
            }
            if (hiddenId) hiddenId.value = opt ? opt.value : '';
        });
    }
  }

  function openModal(id) { document.getElementById(id).style.display = 'flex'; }
  function closeModal(id) { document.getElementById(id).style.display = 'none'; }

  if (createModalBtn) {
    createModalBtn.addEventListener('click', async () => {
        const form = document.getElementById('create-student-form');
        form.reset();
        await loadMajors(form.elements['major_name']);
        setupMajorChange('create-student-form');
        
        // Setup admission year listener for auto-calculation
        const admissionYearInput = form.elements['admission_year'];
        if (admissionYearInput) {
            admissionYearInput.removeEventListener('change', handleAdmissionYearChange);
            admissionYearInput.removeEventListener('input', handleAdmissionYearChange);
            admissionYearInput.addEventListener('change', handleAdmissionYearChange);
            admissionYearInput.addEventListener('input', handleAdmissionYearChange);
        }
        
        openModal('createStudentModal');
    });
  }

  // Helper function to handle admission year change
  function handleAdmissionYearChange(e) {
    const form = e.target.closest('form');
    const admissionYearInput = form.elements['admission_year'];
    const durationInput = form.elements['Duration_year'];
    const expectedGradInput = form.elements['expected_graduation_year'];

    if (!admissionYearInput || !durationInput || !expectedGradInput) return;

    const admYear = Number(admissionYearInput.value);
    const duration = Number(durationInput.value) || 4;

    if (admYear > 0) {
        expectedGradInput.value = admYear + duration;
    }
  }

  const createForm = document.getElementById('create-student-form');
  if (createForm) {
    createForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = createForm.querySelector('.btn-save');
        const oldText = btn.innerHTML;
        const creatingText = getI18nText('form', 'creating', 'Creating...');
        btn.innerHTML = `<i class="fa fa-spinner fa-spin"></i> ${creatingText}`;
        btn.disabled = true;

        const fd = new FormData(createForm);
        const durationYear = Number(fd.get('Duration_year_hidden') || createForm.elements['Duration_year']?.value || 4);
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
                major_id: Number(fd.get('major_id') || fd.get('major_name')), 
                admission_year: Number(fd.get('admission_year')) || null,
                expected_graduation_year: Number(fd.get('expected_graduation_year')) || null,
                Duration_year: durationYear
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
                notify('success', getI18nText('messages', 'createSuccess', 'Student created successfully!'));
                closeModal('createStudentModal');
                loadStudents();
            } else {
                notify('error', result.message || getI18nText('messages', 'createFailed', 'Creation failed'));
            }
        } catch (err) {
            console.error(err);
            notify('error', getI18nText('messages', 'connectionError', 'Connection error'));
        } finally {
            btn.disabled = false;
            btn.innerHTML = oldText;
        }
    });
  }

  async function handleEdit(id) {
    state.editingId = id;
    const form = document.getElementById('edit-student-form');
    
    openModal('editStudentModal');
    
    form.reset();
    
    const majorSelect = form.elements['major_name'];
    await loadMajors(majorSelect);
    setupMajorChange('edit-student-form');

    // Setup admission year listener for auto-calculation
    const admissionYearInput = form.elements['admission_year'];
    if (admissionYearInput) {
        admissionYearInput.removeEventListener('change', handleAdmissionYearChange);
        admissionYearInput.removeEventListener('input', handleAdmissionYearChange);
        admissionYearInput.addEventListener('change', handleAdmissionYearChange);
        admissionYearInput.addEventListener('input', handleAdmissionYearChange);
    }

    const statusSelect = form.elements['student_status'];
    statusSelect.innerHTML = '';
    const statuses = [
        {val: 'active', text: getI18nText('status', 'active', 'Active')},
        {val: 'suspended', text: getI18nText('status', 'suspended', 'Suspended')},
        {val: 'graduated', text: getI18nText('status', 'graduated', 'Graduated')}
    ];
    statuses.forEach(st => {
        const opt = document.createElement('option');
        opt.value = st.val;
        opt.textContent = st.text;
        statusSelect.appendChild(opt);
    });

    try {
        const res = await fetch(`${API_BASE}/${id}`, { credentials: 'include' });
        const json = await res.json();
        
        if (!json.success) throw new Error(json.message);

        const data = json.data;
        const stu = data.student || {};

        const setVal = (name, val) => { if (form.elements[name]) form.elements[name].value = val || ''; };
        
        setVal('first_name', data.first_name);
        setVal('last_name', data.last_name);
        setVal('email', data.email);
        setVal('phone', data.phone);
        setVal('date_of_birth', data.date_of_birth ? data.date_of_birth.split('T')[0] : '');
        setVal('gender', (data.gender || '').toLowerCase());
        setVal('username', data.username);
        
        setVal('student_code', stu.student_code);
        setVal('major_name', stu.major_id); 
        
        // Trigger major change to populate degree_type and duration
        majorSelect.dispatchEvent(new Event('change'));
        
        setVal('admission_year', stu.admission_year);
        setVal('expected_graduation_year', stu.expected_graduation_year);
        setVal('student_status', stu.student_status);

        const selectedOpt = majorSelect.querySelector(`option[value="${stu.major_id}"]`);
        if(selectedOpt && form.elements['degree_type']) {
            form.elements['degree_type'].value = selectedOpt.dataset.degree || '';
        }
        // Sync duration to hidden input
        if(selectedOpt) {
            const durationHidden = form.elements['Duration_year_hidden'];
            if (durationHidden) durationHidden.value = selectedOpt.dataset.duration || 4;
        }

        // Trigger admission year change handler to auto-calculate if needed
        if (admissionYearInput) {
            admissionYearInput.dispatchEvent(new Event('change'));
        }

    } catch (err) {
        console.error(err);
        notify('error', getI18nText('messages', 'loadDetailError', 'Unable to load details'));
    }
  }

  const editForm = document.getElementById('edit-student-form');
  if (editForm) {
    editForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        const btn = editForm.querySelector('.btn-save');
        const oldText = btn.innerHTML;
        const savingText = getI18nText('form', 'saving', 'Saving...');
        btn.innerHTML = `<i class="fa fa-spinner fa-spin"></i> ${savingText}`;
        btn.disabled = true;

        const fd = new FormData(editForm);
        // Get Duration_year from hidden input since disabled fields aren't submitted
        const durationYear = Number(fd.get('Duration_year_hidden') || editForm.elements['Duration_year']?.value || 4);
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
                major_id: Number(fd.get('major_name')),
                Duration_year: durationYear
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
                notify('success', getI18nText('messages', 'updateSuccess', 'Update successful!'));
                closeModal('editStudentModal');
                loadStudents();
            } else {
                notify('error', result.message || getI18nText('messages', 'updateFailed', 'Update failed'));
            }
        } catch (err) {
            console.error(err);
            notify('error', getI18nText('messages', 'connectionError', 'Connection error'));
        } finally {
            btn.disabled = false;
            btn.innerHTML = oldText;
        }
    });
  }

  async function handleDelete(id) {
    const confirmMsg = getI18nText('messages', 'deleteConfirm', 'Are you sure you want to delete this student?');
    if (!confirm(confirmMsg)) return;
    try {
        const res = await fetch(`${API_BASE}/${id}`, { 
            method: 'DELETE', 
            credentials: "include",
            headers: { "Content-Type": "application/json" }
        });
        const result = await res.json();
        if (result.success) {
            notify('success', getI18nText('messages', 'deleteSuccess', 'Deleted successfully!'));
            loadStudents();
        } else {
            notify('error', result.message || getI18nText('messages', 'deleteFailed', 'Delete failed'));
        }
    } catch (err) {
        notify('error', getI18nText('messages', 'connectionError', "Connection error"));
    }
  }

  async function handleRestore(id) {
    const confirmMsg = getI18nText('messages', 'restoreConfirm', 'Do you want to restore this student?');
    if (!confirm(confirmMsg)) return;
    try {
        const res = await fetch(`/assistant/api/student/${id}/restore`, { 
            method: 'POST', 
            credentials: "include",
            headers: { "Content-Type": "application/json" }
        });
        const result = await res.json();
        if (result.success) {
            notify('success', getI18nText('messages', 'restoreSuccess', 'Restored successfully!'));
            loadStudents();
        } else {
            notify('error', result.message || getI18nText('messages', 'restoreFailed', 'Restore failed'));
        }
    } catch (err) {
        notify('error', getI18nText('messages', 'connectionError', "Connection error"));
    }
  }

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
      } else if (btn.classList.contains("restore-btn")) {
        handleRestore(id);
      }
    });
  }

  document.querySelectorAll('.close-modal-btn, .btn-cancel').forEach(btn => {
    btn.addEventListener('click', (e) => {
        const modalId = e.target.getAttribute('data-modal') + 'Modal'; 
        closeModal(modalId);
    });
  });

  window.addEventListener('click', (e) => {
    if (e.target.classList.contains('modal-overlay')) {
        e.target.style.display = 'none';
    }
  });

  if (searchBtn) {
    searchBtn.addEventListener("click", () => {
      state.page = 1;
      state.search = searchInput ? searchInput.value.trim() : "";
      state.major_code = specializationSelect ? specializationSelect.value : "";
      state.student_status = statusSelect ? statusSelect.value : "";
      loadStudents();
    });
  }
  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => { if (e.key === "Enter") searchBtn.click(); });
  }
  
  // Auto-load on filter change
  if (statusSelect) {
    statusSelect.addEventListener("change", () => {
      state.page = 1;
      state.student_status = statusSelect.value;
      loadStudents();
    });
  }
  if (specializationSelect) {
    specializationSelect.addEventListener("change", () => {
      state.page = 1;
      state.major_code = specializationSelect.value;
      loadStudents();
    });
  }
  if (prevBtn) prevBtn.onclick = () => { if (state.page > 1) { state.page--; loadStudents(); }};
  if (nextBtn) nextBtn.onclick = () => { if (state.page < state.totalPages) { state.page++; loadStudents(); }};

  loadMajorsForFilter();
  loadStudents();
});