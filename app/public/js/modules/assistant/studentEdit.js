document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('student-edit-page');
  if (!root) return;

  const form = document.getElementById('edit-student-form');
  const API_BASE = '/assistant/api/students';
  const parts = window.location.pathname.split('/');
  const userId = parts[parts.length - 2]; // /assistant/students/:userId/edit

  // Prefill
  (async () => {
    try {
      const res = await fetch(`${API_BASE}/${userId}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Load failed');
      const s = data.data;

      form.elements['first_name'].value = s.first_name || '';
      form.elements['last_name'].value  = s.last_name || '';
      form.elements['email'].value      = s.email || '';
      form.elements['student_code'].value = s.student?.student_code || '';
      form.elements['major_id'].value     = s.student?.major_id || '';
      form.elements['admission_year'].value = s.student?.admission_year || '';
    } catch (e) {
      console.error(e);
      alert('Không tải được dữ liệu chỉnh sửa');
    }
  })();

  // Submit
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);

    const userData = {
      first_name: fd.get('first_name')?.trim() || undefined,
      last_name: fd.get('last_name')?.trim() || undefined,
      email: fd.get('email')?.trim() || undefined
    };

    const studentData = {
      student_code: fd.get('student_code')?.trim() || undefined,
      major_id: fd.get('major_id') ? Number(fd.get('major_id')) : undefined,
      admission_year: fd.get('admission_year') ? Number(fd.get('admission_year')) : undefined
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
        alert(body.message || 'Cập nhật sinh viên thất bại');
        return;
      }

      alert('Cập nhật sinh viên thành công!');
      window.location.href = `/assistant/students/${userId}`;
    } catch (err) {
      console.error(err);
      alert('Có lỗi khi cập nhật sinh viên');
    }
  });
});
