// public/js/modules/assistant/studentEdit.js
document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('student-edit-page');
  if (!root) return;

  const form = document.getElementById('edit-student-form');
  const API_BASE = '/assistant/api/students';
  const parts = window.location.pathname.split('/');
  const userId = parts[parts.length - 2]; // /assistant/students/:userId/edit

  const getStu = (s) => s?.Student || s?.student || {};
  const getMaj = (s) => getStu(s)?.major || {};

 async function loadMajors(selectedMajorId = null) {
    const selectMajor = form.elements['major_name']; // <select>
    const inputMajorId = form.elements['major_id'];   // <input readonly>
    const degreeTypeEl = form.elements['degree_type'];
    if (!selectMajor || !inputMajorId) return;

    const res = await fetch('/assistant/api/majors', { credentials: 'include' }); // SỬA API
    const json = await res.json();
    const list = Array.isArray(json.data) ? json.data : [];

    // Reset select
    selectMajor.innerHTML = '<option value="">-- Select major --</option>';

    // Đổ option (value = major_id; text = code — name)
    list.forEach(m => {
      const opt = document.createElement('option');
      opt.value = m.major_id;                              // để khi submit có thể lấy lại nếu cần
      opt.textContent = `${m.major_code} — ${m.major_name}`;
      opt.dataset.name = m.major_name;                     // lưu name
      opt.dataset.degree = m.degree_type || '';            // lưu degree_type
      if (String(m.major_id) === String(selectedMajorId)) opt.selected = true;
      selectMajor.appendChild(opt);
    });

    // Set lần đầu sau khi render
    const sel = selectMajor.selectedOptions[0];
    inputMajorId.value = sel ? sel.value : '';             // điền major_id theo option đã chọn
    if (degreeTypeEl) degreeTypeEl.value = sel?.dataset?.degree || '';

    // Khi thay đổi chọn ngành
    selectMajor.addEventListener('change', () => {
      const cur = selectMajor.selectedOptions[0];
      inputMajorId.value = cur ? cur.value : '';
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
      form.elements['gender'].value = (s.gender || '').toLowerCase();

      form.elements['student_code'].value = stu.student_code || '';
      form.elements['major_id'].value     = stu.major_id ?? '';
      form.elements['admission_year'].value = stu.admission_year ?? '';
      form.elements['expected_graduation_year'].value = stu.expected_graduation_year ?? '';
      await loadMajors(stu.major_id);
      // form.elements['major_name'].value = stu.major_name || '';
      const degreeTypeEl = form.elements['degree_type'];
      if (degreeTypeEl) degreeTypeEl.value = maj.degree_type || '';
    } catch (e) {
      console.error(e);
      alert('Không tải được dữ liệu chỉnh sửa');
    }
  })();

  // normalize phone number
  function normalizeVNPhone(raw) {
    if (!raw) return raw;
    let s = raw.trim();
    s = s.replace(/\s+/g, '');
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

    // HTML5 validation
    if (!form.checkValidity()) {
      form.reportValidity();
      return;
    }

    // Extra logic validation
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
      major_id: fd.get('major_id') ? Number(fd.get('major_id')) : undefined,
      admission_year: fd.get('admission_year') ? Number(fd.get('admission_year')) : undefined,
      expected_graduation_year: fd.get('expected_graduation_year')
        ? Number(fd.get('expected_graduation_year'))
        : undefined,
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
      window.location.href = `/assistant/students/${userId}`;
    } catch (err) {
      console.error(err);
      alert('Error updating student');
    }
  });
});
