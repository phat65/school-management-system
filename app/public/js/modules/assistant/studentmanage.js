document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('assistant-student-page');
  if (!root) return;

  const tbody = root.querySelector('.student-table tbody');
  const createNewBtn = root.querySelector('.create-new-btn');
  const searchMainBtn = root.querySelector('.search-btn-main');
  const searchInput = root.querySelector('.search-keyword-input');
  const specializationSelect = root.querySelector('.specialization-select');
  const totalAllEl = root.querySelector('[data-total="all"]');
  const prevBtn = root.querySelector('#prevPage');
  const nextBtn = root.querySelector('#nextPage');
  const pageInfo = root.querySelector('#pageInfo');

  const API_BASE = "/assistant/api/students";

  const state = {
    page: 1,
    limit: 9,
    search: "",
    major_id: "",
    major_code: "",
    totalPages: 1,
  };

  function buildQuery() {
    const p = new URLSearchParams();
    p.set("page", state.page);
    p.set("limit", state.limit);
    if (state.search) p.set("search", state.search);
    if (state.major_id) p.set("major_id", state.major_id);
    if (state.major_code) p.set('major_code', state.major_code);
    p.set('all_depts', 'true');
    return p.toString();
  }

  // === helpers ===
  const safe = (v, fb = '—') => (v === undefined || v === null || v === '' ? fb : v);
  const fmtDate = (d) => {
    if (!d) return '';
    const dt = new Date(d);
    if (Number.isNaN(dt.getTime())) return d;
    const y = dt.getFullYear();
    const m = String(dt.getMonth() + 1).padStart(2, '0');
    const day = String(dt.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  };
  const renderTotalAll = (n) => {
    if (!totalAllEl) return;
    const val = Number.isFinite(n) ? n : 0;
    totalAllEl.textContent = val;
  };

  if (searchInput) {
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        state.page = 1;
        state.search = searchInput.value.trim();
        state.major_code = specializationSelect ? specializationSelect.value : '';
        loadStudents();
      }
    });
  }

  // getters
  const getId = (s) => s.student?.id ?? s.user_id ?? s.id ?? s.student?.student_id ?? "";
  const getName = (s) => s.full_name || s.name || "";
  const getCode = (s) => s.student?.student_code || "";
  const getMajor = (s) =>
    s.student?.major_name ||
    s.student?.major_code ||
    "";
  const getEmail = (s) => s.email || "";
  const getPhone = (s) => s.phone || "";
  const getDob = (s) => fmtDate(s.date_of_birth);
  const getDegree = (s) => s.student?.degree_type || "";
  const getAdmission = (s) => s.student?.admission_year ?? "";
  const getStatus = (s) => s.student?.student_status || "";
  const statusBadge = (st) => {
    const t = (st || "").toLowerCase();
    if (t === "active") return `<span class="badge-soft badge-soft--green">Active</span>`;
    if (t === "suspended") return `<span class="badge-soft badge-soft--amber">Suspended</span>`;
    if (t === "graduated") return `<span class="badge-soft badge-soft--gray">Graduated</span>`;
    return `<span class="badge-soft badge-soft--gray">${t}</span>`;
  };

  function renderTable(list) {
    if (!tbody) return;

    if (!Array.isArray(list) || list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="12" class="text-center">Không có dữ liệu</td></tr>`;
      return;
    }

    tbody.innerHTML = list.map((s, index) => {
      const stt = (state.page - 1) * state.limit + index + 1;

      const deleted = !!s.is_deleted;
      const actions = deleted
        ? `<button class="action-btn restore-btn"><i class="fa-solid fa-rotate-left"></i></button>`
        : `
          <button class="action-btn edit-btn"><i class="fa-regular fa-pen-to-square"></i></button>
          <button class="action-btn delete-btn"><i class="fa-solid fa-trash-can"></i></button>
        `;

      return `
      <tr data-id="${getId(s)}">
        <td class="text-center fw-bold">${stt}</td>
        <td>${safe(getName(s))}</td>
        <td>${safe(getCode(s))}</td>
        <td>${safe(getEmail(s))}</td>
        <td>${safe(getDob(s))}</td>
        <td>${safe(s.gender)}</td>
        <td>${safe(getPhone(s))}</td>
        <td>${safe(getDegree(s))}</td>
        <td>${safe(getAdmission(s))}</td>
        <td>${safe(getMajor(s))}</td>
        <td>${statusBadge(getStatus(s))}</td>
        <td>
          ${actions}
        </td>
      </tr>
    `}).join("");
  }

  function updatePager() {
    if (!pageInfo) return;
    pageInfo.textContent = `Page ${state.page} / ${state.totalPages}`;
    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = state.page >= state.totalPages;
  }

  async function loadStudents() {
    try {
      const query = buildQuery();
      const url = `${API_BASE}?${query}`;
      console.log("Fetch:", url);

      const res = await fetch(url, { credentials: "include" });
      const raw = await res.text();

      let data;
      try { data = JSON.parse(raw); } catch { throw new Error("Error "); }

      if (!res.ok) {
        console.error("API ERROR:", data);
        throw new Error(data.message || "Could not load students");
      }

      const list = Array.isArray(data.data) ? data.data : [];
      state.page = data.current_page || 1;
      state.totalPages = data.total_pages || 1;

      const total =
        data.total_items ??
        data.total ??
        data.count ??
        data.pagination?.total ??
        list.length;

      renderTable(list);
      updatePager();
      renderTotalAll(Number(total));
    } catch (err) {
      console.error("loadStudents ERROR:", err);
      renderTable([]);
      updatePager();
      renderTotalAll(0);
      alert(err.message);
    }
  }

  async function deleteStudent(id) {
    if (!confirm(`Delete Student ${id}?`)) return;

    try {
      const res = await fetch(`${API_BASE}/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json.message || "Delete failed");
        return;
      }

      alert("Delete successful");
      loadStudents();
    } catch (err) {
      console.error(err);
      alert("Delete failed due to error");
    }
  }

  async function restoreStudent(id) {
    if (!confirm(`Restore Student ${id}?`)) return;

    try {
      const res = await fetch(`/assistant/api/student/${id}/restore`, {
        method: "POST",
        credentials: "include",
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        alert(json.message || "Restore failed");
        return;
      }

      alert("Restore successful");
      loadStudents();
    } catch (err) {
      console.error(err);
      alert("Restore failed due to error");
    }
  }

  if (createNewBtn) {
    createNewBtn.addEventListener("click", () => {
      window.location.href = "/assistant/students/create";
    });
  }

  if (tbody) {
    tbody.addEventListener("click", (e) => {
      const btn = e.target.closest(".action-btn");
      if (!btn) return;

      const row = btn.closest("tr");
      const id = row.dataset.id;

      if (btn.classList.contains("edit-btn"))
        window.location.href = `/assistant/students/${id}/edit`;
      else if (btn.classList.contains("delete-btn"))
        deleteStudent(id);
      else if (btn.classList.contains("restore-btn"))
        restoreStudent(id);
    });
  }

  let t;
  if (searchMainBtn) {
    searchMainBtn.addEventListener("click", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.page = 1;
        state.search = searchInput ? searchInput.value.trim() : '';
        state.major_code = specializationSelect ? specializationSelect.value : '';
        loadStudents();
      }, 200);
    });
  }

  if (prevBtn) {
    prevBtn.onclick = () => {
      if (state.page > 1) {
        state.page--;
        loadStudents();
      }
    };
  }
  if (nextBtn) {
    nextBtn.onclick = () => {
      if (state.page < state.totalPages) {
        state.page++;
        loadStudents();
      }
    };
  }

  loadStudents();
});
