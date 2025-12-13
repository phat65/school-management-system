document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('student-detail-page');
  if (!root) return;

  const detailBox = document.getElementById('detail-box');
  const API_BASE = '/assistant/api/students';

  // /assistant/students/:userId
  const parts = window.location.pathname.split('/');
  const userId = parts[parts.length - 1];

  const safe = (v) => (v === null || v === undefined ? '' : v);

  const fmtDate = (d) => {
    if (!d) return '';
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return d; // fallback giữ nguyên chuỗi nếu không parse được
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const yyyy = dt.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  };

  const statusBadge = (txt) => {
    const t = (txt || '').toLowerCase();
    const color =
      t === 'active' ? '#16a34a' :
      t === 'suspended' ? '#f59e0b' :
      t === 'inactive' ? '#ef4444' : '#64748b';
    return `<span style="display:inline-block;padding:2px 10px;border-radius:999px;
                    font-size:12px;font-weight:700;color:#fff;background:${color}">
              ${safe(txt)}
            </span>`;
  };

  (async () => {
    try {
      const res = await fetch(`${API_BASE}/${userId}`, { credentials: 'include' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Load detail failed');

      const u   = data.data || {};
      const stu = u.Student ?? u.student ?? {};
      const maj = stu.major ?? {};
      const dept = maj.departments ?? {};
      const adv  = stu.lecturer ?? {};
      const advUser = adv.user ?? {};

      // Chuẩn hóa các giá trị hay dùng
      const fullName = u.full_name || `${u.last_name ?? ''} ${u.first_name ?? ''}`.trim();

      // Render theo cặp label/value (khớp CSS bạn đang dùng)
      detailBox.innerHTML = `
        <div class="detail-card">
          <div class="detail-row">
            <div class="detail-label">User ID</div>
            <div class="detail-value"><b>${safe(u.user_id)}</b></div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Full name</div>
            <div class="detail-value"><b>${safe(fullName)}</b></div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Email</div>
            <div class="detail-value">${safe(u.email)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Phone</div>
            <div class="detail-value">${safe(u.phone)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Date of birth</div>
            <div class="detail-value">${fmtDate(u.date_of_birth)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Gender</div>
            <div class="detail-value">${safe(u.gender)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Address</div>
            <div class="detail-value">${safe(u.address)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Student code</div>
            <div class="detail-value"><b>${safe(stu.student_code)}</b></div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Major</div>
            <div class="detail-value">${safe(stu.major_name)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Degree type</div>
            <div class="detail-value">${safe(stu.degree_type)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Status</div>
            <div class="detail-value">${statusBadge(stu.student_status)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Admission year</div>
            <div class="detail-value">${safe(stu.admission_year)}</div>
          </div>
          <div class="detail-row">
            <div class="detail-label">Expected graduation</div>
            <div class="detail-value">${safe(stu.expected_graduation_year)}</div>
          </div>
      `;
    } catch (e) {
      detailBox.innerHTML = `<div class="detail-card"><div class="loading">Can't load student detail.</div></div>`;
      console.error(e);
    }
  })();
});
