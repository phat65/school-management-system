document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('student-detail-page');
  if (!root) return;

  const detailBox = document.getElementById('detail-box');
  const API_BASE = '/assistant/api/students';

  // Lấy userId từ URL /assistant/students/:userId
  const parts = window.location.pathname.split('/');
  const userId = parts[parts.length - 1];

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/${userId}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Load detail failed');

      const s = data.data; // {user_id, name, student: {...}}
      detailBox.innerHTML = `
        <div><b>ID:</b> ${s.user_id}</div>
        <div><b>Name:</b> ${s.name || s.full_name || ''}</div>
        <div><b>Email:</b> ${s.email || ''}</div>
        <div><b>Student code:</b> ${s.student?.student_code || ''}</div>
        <div><b>Major:</b> ${s.student?.major_code || s.student?.major_name || ''}</div>
        <div><b>Admission year:</b> ${s.student?.admission_year || ''}</div>
        <div><b>Status:</b> ${s.student?.student_status || ''}</div>
      `;
    } catch (e) {
      detailBox.textContent = 'Không tải được chi tiết sinh viên.';
      console.error(e);
    }
  })();
});
