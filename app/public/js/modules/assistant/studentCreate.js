// public/js/modules/assistant/studentCreate.js
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('create-student-form');
  if (!form) return;

  const API_BASE = '/assistant/api/students';
  const submitBtn = form.querySelector('button[type="submit"]');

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

    // Bắt buộc chọn major (dựa trên select), không cần hiển thị major_id
    if (!val('major_name')) {
      alert('Vui lòng chọn chuyên ngành');
      form.elements['major_name'].focus();
      return false;
    }
    return true;
  }

  async function loadMajors() {
    const sel = form.elements['major_name'];     // select hiển thị
    const majorIdHidden = form.elements['major_id']; // input hidden
    const degreeType = form.elements['degree_type']; // disabled (optional)
    if (!sel || !majorIdHidden) return;

    try {
      const res = await fetch('/assistant/api/majors', { credentials: 'include' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || 'Không tải được danh sách ngành');

      const majors = Array.isArray(json.data) ? json.data : [];
      sel.innerHTML = '<option value="">-- Select major --</option>';

      majors.forEach(m => {
        const opt = document.createElement('option');
        opt.value = String(m.major_id); // dùng để map về id
        opt.textContent = `${m.major_code} — ${m.major_name}`;
        opt.dataset.degree = m.degree_type || '';
        sel.appendChild(opt);
      });

      const sync = () => {
        const o = sel.selectedOptions[0];
        majorIdHidden.value = o ? o.value : '';                 // populate input hidden
        if (degreeType) degreeType.value = o?.dataset?.degree || '';
      };

      sel.addEventListener('change', sync);
      sync(); // init
    } catch (err) {
      console.error(err);
    }
  }
  loadMajors().catch(console.error);

  // Submit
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
      phone: form.elements['phone'] ? normalizeVNPhone(val('phone')) : undefined,
      date_of_birth: form.elements['date_of_birth'] ? (val('date_of_birth') || undefined) : undefined,
      gender: form.elements['gender'] ? (val('gender')?.toLowerCase() || undefined) : undefined,
    };

    const studentData = {
      student_code: val('student_code') || undefined,
      major_id: toNumOrUndef(val('major_id')),                 // lấy từ input hidden
      admission_year: toNumOrUndef(val('admission_year')),
      expected_graduation_year: toNumOrUndef(val('expected_graduation_year')),
      Duration_year: toNumOrUndef(val('Duration_year')) ?? 4,  // mặc định 4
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
      window.location.href = '/assistant/students/create';
    } catch (err) {
      console.error(err);
      alert('Có lỗi khi tạo sinh viên');
    } finally {
      if (submitBtn) submitBtn.disabled = false;
    }
  });
});
