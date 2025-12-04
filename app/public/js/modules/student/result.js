(function () {
    // Prevent double load
    if (window.__RESULT_JS_LOADED__) {
        return;
    }
    window.__RESULT_JS_LOADED__ = true;

    function getCurrentStudentId() {
        return window.__APP__?.currentStudentId || 
               window.currentStudentId || 
               document.body.dataset.currentStudentId || '';
    }

    let isLoading = false;

    async function loadGrades(options = { notify: false }) {
        const currentStudentId = getCurrentStudentId();
        const semesterEl = document.getElementById('semesterFilter');
        const semesterId = semesterEl ? semesterEl.value : '';
        const tableBody = document.getElementById('gradeTableBody');
        const loadingMsg = document.getElementById('loadingMsg');

        if (!tableBody) return;

        tableBody.innerHTML = '';
        if (loadingMsg) loadingMsg.style.display = 'block';

        try {
            if (!currentStudentId) {
                Toast.error('Không xác định được sinh viên. Vui lòng đăng nhập lại.');
                tableBody.innerHTML = '<tr><td colspan="11" class="text-center text-muted">Không xác định được sinh viên.</td></tr>';
                return;
            }

            let apiUrl = `/student/api/${currentStudentId}/enrollmentStudent`;
            if (semesterId) apiUrl += `?semesterId=${semesterId}`;

            const response = await fetch(apiUrl);
            const result = await response.json();

            if (!response.ok) {
                Toast.error(result.message || 'Lỗi tải dữ liệu');
                tableBody.innerHTML = '<tr><td colspan="11" class="text-danger text-center">Lỗi khi tải bảng điểm</td></tr>';
                return;
            }

            const data = result.data || result;

            if (!Array.isArray(data) || data.length === 0) {
                Toast.info('Chưa có dữ liệu bảng điểm');
                tableBody.innerHTML = '<tr><td colspan="11" class="text-center">Chưa có dữ liệu</td></tr>';
                return;
            }

            const html = data.map(item => {
                const course = item.course || {};
                const lecturer = item.lecturer || {};
                const attendance = item.attendance || { attended_sessions: 0, total_sessions: 0 };
                const grades = item.grades || {};
                return `
                    <tr>
                        <td>${course.course_code || '-'}</td>
                        <td>${course.course_name || '-'}</td>
                        <td>${course.credits ?? '-'}</td>
                        <td>${lecturer.name || '-'}</td>
                        <td>${attendance.attended_sessions ?? 0}/${attendance.total_sessions ?? 0}</td>
                        <td>${grades.midterm ?? '-'}</td>
                        <td>${grades.final ?? '-'}</td>
                        <td>${grades.total ?? '-'}</td>
                        <td>${grades.letter ?? '-'}</td>
                        <td>
                            <span class="badge ${grades.passed ? 'bg-success' : 'bg-danger'}">
                                ${grades.passed ? 'Đậu' : 'Trượt'}
                            </span>
                        </td>
                        <td>${item.notes || '-'}</td>
                    </tr>
                `;
            }).join('');

            tableBody.innerHTML = html;
            Toast.success('Tải dữ liệu thành công');

        } catch (err) {
            console.error(err);
            Toast.error('Không thể kết nối đến server');
            tableBody.innerHTML = '<tr><td colspan="11" class="text-danger text-center">Lỗi kết nối</td></tr>';
        } finally {
            if (loadingMsg) loadingMsg.style.display = 'none';
        }
    }

    // expose for manual refresh
    window.loadGrades = loadGrades;

    // Attach handlers safely; only auto-load when study results tab is active.
    function attachHandlers() {
        const sem = document.getElementById('semesterFilter');
        if (sem && !sem.dataset.listenerAdded) {
            sem.dataset.listenerAdded = '1';
            sem.addEventListener('change', () => loadGrades({ notify: false }));
        }

        const tableBody = document.getElementById('gradeTableBody');
        const studyTab = document.getElementById('study_result_content');

        if (!tableBody) return;

        if (studyTab && studyTab.classList.contains('active')) {
            setTimeout(() => loadGrades({ notify: false }), 50);
            return;
        }

        document.addEventListener('click', function (e) {
            const a = e.target.closest && e.target.closest('a');
            if (!a) return;
            const targetId = a.dataset && a.dataset.target;
            if (targetId === 'study_result_content') {
                setTimeout(() => loadGrades({ notify: false }), 50);
            }
        }, { passive: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', attachHandlers, { once: true });
    } else {
        attachHandlers();
    }
})();