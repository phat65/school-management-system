document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('create-student-form');
  if (!form) return;

  const API_BASE = '/assistant/api/students';

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    const fd = new FormData(form);
    const userData = {
      username: fd.get('username')?.trim(),
      password: fd.get('password')?.trim(),
      first_name: fd.get('first_name')?.trim(),
      last_name: fd.get('last_name')?.trim(),
      email: fd.get('email')?.trim()
    };

    const studentData = {
      student_code: fd.get('student_code')?.trim(),
      major_id: Number(fd.get('major_id')),
      admission_year: Number(fd.get('admission_year'))
    };

    try {
      const res = await fetch(API_BASE, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userData, studentData })
      });

      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(body.message || 'Tạo sinh viên thất bại');
        return;
      }
      alert('Tạo sinh viên thành công!');
      window.location.href = '/assistant/student';
    } catch (err) {
      console.error(err);
      alert('Có lỗi khi tạo sinh viên');
    }
  });
});
