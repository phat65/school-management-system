// public/js/modules/assistant/studentCreate.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('create-student-form');
  if (!form) return;

  const API_BASE = '/assistant/api/students';
  const submitBtn = form.querySelector('button[type="submit"]');

  // ------ Helpers ------
  const val = (name) => (form.elements[name]?.value ?? '').trim();
  const toNumOrUndef = (s) => {
    if (s === '' || s == null) return undefined;
    const n = Number(s);
    return Number.isNaN(n) ? undefined : n;
  };
  const normalizeVNPhone = (raw) => {
    if (!raw) return raw;
    let s = raw.trim().replace(/\s+/g, '');
    if (s.startsWith('84')) s = '+' + s;
    if (s.startsWith('+84')) return s;
    if (s.startsWith('0')) return s;
    return s;
  };

  function extraValidate() {
    // HTML5 trước
    if (!form.checkValidity()) {
      form.reportValidity();
      return false;
    }

    const email = val('email');
    const eduRegex = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.edu\.vn$/;
    if (!eduRegex.test(email)) {
      alert('Email phải kết thúc bằng .edu.vn');
      form.elements['email'].focus();
      return false;
    }

    const adYear = toNumOrUndef(val('admission_year'));
    const gradYear = toNumOrUndef(val('expected_graduation_year'));
    if (adYear && gradYear && gradYear < adYear) {
      alert('Expected graduation year phải ≥ Admission year');
      form.elements['expected_graduation_year'].focus();
      return false;
    }

    if (form.elements['major_id'] && form.elements['major_id'].value === '') {
      alert('Vui lòng chọn chuyên ngành');
      (form.elements['major_name'] || form.elements['major_id']).focus();
      return false;
    }

    return true;
  }

  async function loadMajors() {
    const sel = form.elements['major_name'];  // <select id="major_name">
    const majorIdInput = form.elements['major_id']; // <input id="major_id" readonly>
    const degreeType = form.elements['degree_type']; // optional, disabled
    if (!sel || !majorIdInput) return; 

    try {
      const res = await fetch('/assistant/api/majors', { credentials: 'include' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Không tải được danh sách ngành');

      const majors = Array.isArray(json.data) ? json.data : [];
      sel.innerHTML = '<option value="">-- Select major --</option>';
      majors.forEach(m => {
        const opt = document.createElement('option');
        opt.value = String(m.major_id);
        opt.textContent = `${m.major_code} — ${m.major_name}`;
        opt.dataset.degree = m.degree_type || '';
        sel.appendChild(opt);
      });

      const sync = () => {
        const o = sel.selectedOptions[0];
        majorIdInput.value = o ? o.value : '';
        if (degreeType) degreeType.value = o?.dataset?.degree || '';
      };
      sel.addEventListener('change', sync);
      sync();
    } catch (err) {
      console.error(err);
    }
  }
  loadMajors().catch(console.error);

  // ------ Submit ------
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (!extraValidate()) return;

    if (submitBtn) submitBtn.disabled = true;

    const userData = {
      username: val('username') || undefined,
      password: val('password') || undefined,
      first_name: val('first_name') || undefined,
      last_name: val('last_name') || undefined,
      email: val('email') || undefined,
      // Các field dưới đây nếu form bạn có:
      phone: form.elements['phone'] ? normalizeVNPhone(val('phone')) : undefined,
      date_of_birth: form.elements['date_of_birth'] ? val('date_of_birth') || undefined : undefined,
      gender: form.elements['gender'] ? (val('gender')?.toLowerCase() || undefined) : undefined
    };

    const studentData = {
      student_code: val('student_code') || undefined,
      major_id: toNumOrUndef(val('major_id')) ?? toNumOrUndef(val('majorId')) /* fallback */,
      admission_year: toNumOrUndef(val('admission_year')),
      expected_graduation_year: toNumOrUndef(val('expected_graduation_year')),
      student_status: form.elements['student_status'] ? (val('student_status') || undefined) : undefined,
      academic_advisor_id: toNumOrUndef(val('academic_advisor_id'))
    };

    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userData, studentData })
      });

      const bodyText = await res.text();
      let body;
      try { body = JSON.parse(bodyText); } catch { body = { message: bodyText }; }

      if (!res.ok) {
        alert(body.message || 'Tạo sinh viên thất bại');
        return;
      }

      alert('Tạo sinh viên thành công!');
      // Điều hướng về list hoặc detail
      const newId = body?.data?.user_id;
      window.location.href = newId ? `/assistant/students/${newId}` : '/assistant/student';
    } catch (err) {
      console.error(err);
      alert('Có lỗi khi tạo sinh viên');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
});
