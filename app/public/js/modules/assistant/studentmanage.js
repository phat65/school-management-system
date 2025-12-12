// public/js/modules/assistant/studentmanage.js
document.addEventListener('DOMContentLoaded', () => {
  const root = document.getElementById('assistant-student-page');
  if (!root) return;

  console.log("📌 Student Manage Page Loaded");

  const tbody = root.querySelector('.student-table tbody');
  const createNewBtn = root.querySelector('.create-new-btn');
  const searchMainBtn = root.querySelector('.search-btn-main');
  const searchInput = root.querySelector('.search-keyword-input');
  const specializationSelect = root.querySelector('.specialization-select');

  const prevBtn = root.querySelector('#prevPage');
  const nextBtn = root.querySelector('#nextPage');
  const pageInfo = root.querySelector('#pageInfo');

  const API_BASE = "/assistant/api/students";

  const state = {
    page: 1,
    limit: 10,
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
  searchInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter") {
    state.page = 1;
    state.search = searchInput.value.trim();
    state.major_code = specializationSelect.value;
    loadStudents();
  }
});

  const getId = (stu) => stu.user_id || stu.id || "";
  const getName = (stu) => stu.full_name || stu.name || "";
  const getMajor = (stu) =>
    stu.student?.major_code || stu.student?.major_name || "";

  function renderTable(list) {
    if (!tbody) return;

    if (!Array.isArray(list) || list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4">Không có dữ liệu</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map(
        (s) => `
      <tr data-id="${getId(s)}">
        <td>${getId(s)}</td>
        <td>${getName(s)}</td>
        <td>${getMajor(s)}</td>
        <td>
          <button class="action-btn details-btn">Details</button>
          <button class="action-btn edit-btn">Edit</button>
          <button class="action-btn delete-btn">Delete</button>
        </td>
      </tr>`
      )
      .join("");
  }

  function updatePager() {
    pageInfo.textContent = `Page ${state.page} / ${state.totalPages}`;
    prevBtn.disabled = state.page <= 1;
    nextBtn.disabled = state.page >= state.totalPages;
  }

  async function loadStudents() {
    try {
      const query = buildQuery();
      const url = `${API_BASE}?${query}`;
      console.log("Fetch:", url);

      const res = await fetch(url, { credentials: "include" });
      const raw = await res.text();

      console.log(" RAW RESPONSE:", raw);

      let data;
      try {
        data = JSON.parse(raw);
      } catch {
        throw new Error("Error ");
      }

      if (!res.ok) {
        console.error("API ERROR:", data);
        throw new Error(data.message || "Could not load students");
      }

      const list = Array.isArray(data.data) ? data.data : [];

      state.page = data.current_page || 1;
      state.totalPages = data.total_pages || 1;

      renderTable(list);
      updatePager();
    } catch (err) {
      console.error("loadStudents ERROR:", err);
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

      if (btn.classList.contains("details-btn"))
        window.location.href = `/assistant/students/${id}`;
      else if (btn.classList.contains("edit-btn"))
        window.location.href = `/assistant/students/${id}/edit`;
      else if (btn.classList.contains("delete-btn")) deleteStudent(id);
    });
  }

  let t;
  if (searchMainBtn) {
    searchMainBtn.addEventListener("click", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        state.page = 1;
        state.search = searchInput.value.trim();
        state.major_code = specializationSelect.value;   
        loadStudents();
      }, 200);
    });
  }
  prevBtn.onclick = () => {
    if (state.page > 1) {
      state.page--;
      loadStudents();
    }
  };

  nextBtn.onclick = () => {
    if (state.page < state.totalPages) {
      state.page++;
      loadStudents();
    }
  };

  loadStudents();
});
