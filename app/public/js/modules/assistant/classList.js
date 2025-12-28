document.addEventListener('DOMContentLoaded', () => {
  const table = document.querySelector('.class-table');
  if (!table) return;
  const container = table.closest('.class-list-container');

  const state = {
    page: 1,
    limit: 10,
    search: '',
    totalPages: 1
  };
  const i18n = (window.i18nData && window.i18nData.gradeList) || { enterGrade: 'Nhập điểm' };
  // find controls in the view (made consistent with student pages)
  const searchInput = container.querySelector('.search-keyword-input') || container.querySelector('#class-search-input');
  const searchBtn = container.querySelector('.search-btn-main') || container.querySelector('#class-search-btn');
  const prevBtn = container.querySelector('#prevPage') || container.querySelector('#class-prev-page');
  const nextBtn = container.querySelector('#nextPage') || container.querySelector('#class-next-page');
  const pageInfo = container.querySelector('#pageInfo') || container.querySelector('#class-pagination-info');
  const totalAllEl = container.querySelector('[data-total="all"]');

  if (searchBtn) searchBtn.onclick = () => { state.page = 1; state.search = (searchInput && searchInput.value) ? searchInput.value.trim() : ''; loadClasses(); };
  if (searchInput) searchInput.addEventListener('keydown', e => { if (e.key === 'Enter' && searchBtn) searchBtn.click(); });
  if (prevBtn) prevBtn.onclick = () => { if (state.page > 1) { state.page--; loadClasses(); } };
  if (nextBtn) nextBtn.onclick = () => { if (state.page < state.totalPages) { state.page++; loadClasses(); } };

  async function loadClasses() {
    const tbody = table.querySelector('tbody');
    tbody.innerHTML = `<tr><td colspan="4" class="text-center py-4"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải...</td></tr>`;
    try {
      const params = new URLSearchParams({
        page: state.page,
        limit: state.limit
      });
      if (state.search) params.set('search', state.search);
        const res = await fetch(`/assistant/api/grade-classes?${params.toString()}`, { credentials: 'same-origin' });
      if (!res.ok) throw new Error('Lỗi tải dữ liệu');
      const data = await res.json();
      const list = Array.isArray(data.data) ? data.data : [];
      state.page = data.current_page || 1;
      state.totalPages = data.total_pages || 1;
      if (totalAllEl && typeof data.total !== 'undefined') totalAllEl.textContent = data.total;
      renderTable(list);
      updatePagination();
    } catch (err) {
      tbody.innerHTML = `<tr><td colspan="4" class="text-center text-danger">Lỗi tải dữ liệu</td></tr>`;
    }
  }

  function renderTable(list) {
    const tbody = table.querySelector('tbody');
    if (!tbody) return;
    if (list.length === 0) {
      tbody.innerHTML = `<tr><td colspan="4" class="text-center py-5 text-muted">Không có dữ liệu</td></tr>`;
      return;
    }
    tbody.innerHTML = list.map((c, idx) => `
      <tr>
        <td class="text-center text-muted fw-bold">${(state.page - 1) * state.limit + idx + 1}</td>
        <td>
          <div class="class-name">${c.class_name}</div>
          ${c.course && c.course.course_name ? `<div class="course-name"><i class="bi bi-book"></i> ${c.course.course_name}</div>` : ''}
        </td>
        <td class="text-center"><span class="badge-code">${c.class_code || '-'}</span></td>
        <td class="text-center">
          <a href="/assistant/grade/${c.class_id}" class="btn-action"><i class="bi bi-pencil-square"></i> ${i18n.enterGrade}</a>
        </td>
      </tr>
    `).join('');
  }

  function updatePagination() {
    if (pageInfo) pageInfo.textContent = `Trang ${state.page} / ${state.totalPages}`;
    if (prevBtn) prevBtn.disabled = state.page <= 1;
    if (nextBtn) nextBtn.disabled = state.page >= state.totalPages;
  }

  loadClasses();
});
