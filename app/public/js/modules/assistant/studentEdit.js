document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('edit-student-form');
  if (!form) return;

  function getI18nText(category, key, defaultText) {
    if (window.i18nData && window.i18nData.studentManager && window.i18nData.studentManager[category]) {
        return window.i18nData.studentManager[category][key] || defaultText;
    }
    return defaultText;
  }

  const API_BASE = '/assistant/api/students';
  const pathParts = window.location.pathname.split('/');
  const userId = pathParts[pathParts.length - 2];

  const STATUSES = ['active', 'suspended', 'graduated'];

  function renderStatusOptions(selectEl, current) {
    if (!selectEl) return;
    const cur = String(current || '').toLowerCase();
    selectEl.innerHTML = '';
    
    const statusMap = {
        'active': getI18nText('status', 'active', 'Hoạt động'),
        'suspended': getI18nText('status', 'suspended', 'Đình chỉ'),
        'graduated': getI18nText('status', 'graduated', 'Tốt nghiệp')
    };

    STATUSES.forEach(st => {
      const opt = document.createElement('option');
      opt.value = st;
      opt.textContent = statusMap[st] || (st.charAt(0).toUpperCase() + st.slice(1));
      if (st === cur) opt.selected = true;
      selectEl.appendChild(opt);
    });
  }

  // --- Auto-calculate graduation year ---
  function autoCalculateGraduationYear() {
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

  // --- Helpers ---
  const notify = (type, msg) => {
    if (window.showToast) window.showToast(type, msg);
    else alert(type === 'error' ? `${getI18nText('messages', 'errorPrefix', 'Lỗi')}: ${msg}` : msg);
  };

  const normalizePhone = (raw) => {
    if (!raw) return raw;
    let s = raw.trim().replace(/\s+/g, '');
    if (s.startsWith('84')) s = '+' + s;
    return s;
  };

  // --- Load Majors & Data ---
  async function initForm() {
    try {
      const resUser = await fetch(`${API_BASE}/${userId}`, { credentials: 'include' });
      const jsonUser = await resUser.json();
      
      if (!jsonUser.success && !jsonUser.data) {
        notify('error', getI18nText('messages', 'notFound', 'Không tìm thấy dữ liệu sinh viên'));
        return;
      }

      const s = jsonUser.data;
      const stu = s.student || {};

      const deptInput = document.getElementById('current-department-id');
      const deptId = deptInput ? deptInput.value : null;
      
      const majorSelect = form.elements['major_name'];
      const durationInput = form.elements['Duration_year'];
      const admissionYearInput = form.elements['admission_year'];
      
      if (deptId && majorSelect) {
        const resMajor = await fetch(`/assistant/api/department/${deptId}/majors`);
        const jsonMajor = await resMajor.json();
        
        const defaultOption = getI18nText('form', 'selectMajorDefault', '-- Chọn ngành --');
        majorSelect.innerHTML = `<option value="">${defaultOption}</option>`;
        
        (jsonMajor.data || []).forEach(m => {
          const opt = document.createElement('option');
          opt.value = m.major_id;
          opt.textContent = `${m.major_code} — ${m.major_name}`;
          opt.dataset.degree = m.degree_type;
          opt.dataset.duration = m.duration_years || 4;
          if (m.major_id == stu.major_id) opt.selected = true;
          majorSelect.appendChild(opt);
        });

        // Event listener update degree type and duration
        majorSelect.addEventListener('change', () => {
          const sel = majorSelect.selectedOptions[0];
          if (form.elements['degree_type']) form.elements['degree_type'].value = sel?.dataset.degree || '';
          if (durationInput) {
            const duration = sel?.dataset.duration || 4;
            durationInput.value = duration;
            // Sync to hidden input for form submission
            const durationHidden = form.elements['Duration_year_hidden'];
            if (durationHidden) durationHidden.value = duration;
            autoCalculateGraduationYear();
          }
        });

        // Trigger change event to populate duration from selected major
        majorSelect.dispatchEvent(new Event('change'));
      }

      const setVal = (name, val) => { if (form.elements[name]) form.elements[name].value = val || ''; };
      
      setVal('first_name', s.first_name);
      setVal('last_name', s.last_name);
      setVal('email', s.email);
      setVal('phone', s.phone);
      setVal('date_of_birth', s.date_of_birth ? s.date_of_birth.split('T')[0] : '');
      setVal('gender', (s.gender || '').toLowerCase());
      setVal('username', s.username);
      
      setVal('student_code', stu.student_code);
      setVal('admission_year', stu.admission_year);
      setVal('expected_graduation_year', stu.expected_graduation_year);
      setVal('student_status', stu.student_status);

      // Render status select so user can choose
      renderStatusOptions(form.elements['student_status'], stu.student_status);

      // Setup admission year listener for auto-calculation
      if (admissionYearInput) {
        admissionYearInput.addEventListener('change', autoCalculateGraduationYear);
        admissionYearInput.addEventListener('input', autoCalculateGraduationYear);
      }

    } catch (err) {
      console.error(err);
      notify('error', getI18nText('messages', 'loadDetailError', 'Lỗi khi tải dữ liệu ban đầu'));
    }
  }

  initForm();

  // --- Submit Handler ---
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!form.checkValidity()) { form.reportValidity(); return; }
    
    const email = form.elements['email'].value;
    if (!email.includes('@')) { 
        notify('error', getI18nText('validation', 'emailInvalid', 'Email không hợp lệ')); 
        return; 
    }

    // Validate password if provided
    const password = form.elements['password']?.value.trim();
    if (password && password.length < 8) {
        notify('error', getI18nText('validation', 'passwordMinLength', 'Mật khẩu phải có ít nhất 8 ký tự'));
        return;
    }

    const submitBtn = form.querySelector('button[type="submit"]');
    const oldText = submitBtn.innerHTML;
    submitBtn.disabled = true;
    const savingText = getI18nText('form', 'saving', 'Đang lưu...');
    submitBtn.innerHTML = `<i class="fa fa-spinner fa-spin"></i> ${savingText}`;

    const fd = new FormData(form);
    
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
      const res = await fetch(`${API_BASE}/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(payload)
      });

      const result = await res.json();

      if (result.success) {
        notify('success', getI18nText('messages', 'updateSuccess', 'Cập nhật thành công!'));
        setTimeout(() => window.location.href = '/assistant/student', 1000);
      } else {
        console.error("Update failed:", result);
        notify('error', result.message || getI18nText('messages', 'updateFailed', 'Cập nhật thất bại. Vui lòng kiểm tra lại dữ liệu.'));
      }
    } catch (err) {
      console.error(err);
      notify('error', getI18nText('messages', 'connectionError', 'Lỗi kết nối hệ thống'));
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = oldText;
    }
  });
});