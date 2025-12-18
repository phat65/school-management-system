document.addEventListener('DOMContentLoaded', () => {
  console.log('studentEdit.js: script loaded and DOMContentLoaded fired');
  const root = document.getElementById('student-edit-page');
  if (!root) return;

  const form = document.getElementById('edit-student-form');
  const API_BASE = '/assistant/api/students';
  const parts = window.location.pathname.split('/');
  const userId = parts[parts.length - 2];
  const STATUSES = ['active', 'suspended', 'graduated'];
  const getStu = (s) => s?.Student || s?.student || {};
  const getMaj = (s) => getStu(s)?.major || {};
  function renderStatusSelect(selectEl, current) {
  if (!selectEl) return;
  const cur = String(current || '').toLowerCase();
  selectEl.innerHTML = ''; // reset

  STATUSES.forEach(st => {
    const opt = document.createElement('option');
    opt.value = st;
    opt.textContent = st.charAt(0).toUpperCase() + st.slice(1); 
    if (st === cur) {
      opt.selected = true;
      opt.disabled = true;   
      opt.dataset.locked = '1';
    }
    selectEl.appendChild(opt);
  });

  if (!STATUSES.includes(cur)) {
    selectEl.value = 'active';
  }
}

  async function loadMajors(selectedMajorId = null) {
    const selectMajor = form.elements['major_name'];
    const degreeTypeEl = form.elements['degree_type'];

    const deptInput = document.getElementById('current-department-id');
    const department = deptInput ? deptInput.value : null;

    if (!department) {
        console.error("Không tìm thấy Department ID");
        return; 
    }
    if (!selectMajor) return;

    const url = `/assistant/api/department/${department}/majors`;
    const list = Array.isArray(json.data) ? json.data : [];

    selectMajor.innerHTML = '<option value="">-- Select major --</option>';

    list.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.major_id;
      opt.textContent = `${m.major_code} — ${m.major_name}`;
      opt.dataset.degree = m.degree_type || '';
      if (String(m.major_id) === String(selectedMajorId)) opt.selected = true;
      selectMajor.appendChild(opt);
    });

    const sel = selectMajor.selectedOptions[0];
    if (degreeTypeEl) degreeTypeEl.value = sel?.dataset?.degree || '';

    selectMajor.addEventListener('change', () => {
      const cur = selectMajor.selectedOptions[0];
      if (degreeTypeEl) degreeTypeEl.value = cur?.dataset?.degree || '';
    });
  }

  // Prefill
  (async () => {
    try {
      const res = await fetch(`${API_BASE}/${userId}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Load failed');

      const s = data.data || {};
      const stu = getStu(s);
      const maj = getMaj(s);

      form.elements['first_name'].value = s.first_name || '';
      form.elements['last_name'].value  = s.last_name || '';
      form.elements['email'].value      = s.email || '';
      form.elements['phone'].value      = s.phone || '';
      form.elements['date_of_birth'].value = s.date_of_birth || '';
      form.elements['Duration_year'].value = 4; 
      form.elements['gender'].value = (s.gender || '').toLowerCase();

      form.elements['student_code'].value = stu.student_code || '';
      form.elements['admission_year'].value = stu.admission_year ?? '';
      form.elements['expected_graduation_year'].value = stu.expected_graduation_year ?? '';

      await loadMajors(stu.major_id);
      renderStatusSelect(form.elements['student_status'], stu.student_status);

      const degreeTypeEl = form.elements['degree_type'];
      if (degreeTypeEl) degreeTypeEl.value = maj.degree_type || '';
    } catch (e) {
      console.error(e);
      alert('Không tải được dữ liệu chỉnh sửa');
    }
  })();

  function normalizeVNPhone(raw) {
    if (!raw) return raw;
    let s = raw.trim().replace(/\s+/g, '');
    if (s.startsWith('84')) s = '+' + s;
    if (s.startsWith('+84')) return s;
    if (s.startsWith('0')) return s;
    return s;
  }

  function extraValidate() {
    const email = form.elements['email'].value.trim();
    const eduRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.edu\.vn$/;
    if (!eduRegex.test(email)) {
      alert('Email phải kết thúc bằng .edu.vn');
      form.elements['email'].focus();
      return false;
    }
    const adYear = Number(form.elements['admission_year'].value);
    const gradYear = Number(form.elements['expected_graduation_year'].value);
    if (gradYear && adYear && gradYear < adYear) {
      alert('Expected graduation year phải >= Admission year.');
      form.elements['expected_graduation_year'].focus();
      return false;
    }
    return true;
  }

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    if (!form.checkValidity()) { form.reportValidity(); return; }
    if (!extraValidate()) return;

    const fd = new FormData(form);

    const userData = {
      first_name: fd.get('first_name')?.trim() || undefined,
      last_name:  fd.get('last_name')?.trim()  || undefined,
      email:      fd.get('email')?.trim()      || undefined,
      phone:      normalizeVNPhone(fd.get('phone')),
      date_of_birth: fd.get('date_of_birth') || undefined,
      gender: (fd.get('gender') || '').toLowerCase() || undefined
    };

    const studentData = {
      student_code: fd.get('student_code')?.trim() || undefined,
      admission_year: fd.get('admission_year') ? Number(fd.get('admission_year')) : undefined,
      expected_graduation_year: fd.get('expected_graduation_year')
        ? Number(fd.get('expected_graduation_year'))
        : undefined,
      Duration_year: fd.get('Duration_year') ? Number(fd.get('Duration_year')) : undefined,
      student_status: (fd.get('student_status') || '').toLowerCase() || undefined,
      major_id: fd.get('major_name') ? Number(fd.get('major_name')) : undefined,
    };

    try {
      const res = await fetch(`${API_BASE}/${userId}`, {
        method: 'PUT',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userData, studentData })
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(body.message || 'Error updating student');
        return;
      }

      alert('Update successful!');
      window.location.href = `/assistant/student`;
    } catch (err) {
      console.error(err);
      alert('Error updating student');
    }
  });
});
