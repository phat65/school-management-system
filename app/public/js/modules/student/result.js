(function () {

    function getCurrentStudentId() {
        return window.__APP__?.currentStudentId || window.currentStudentId || document.body.dataset.currentStudentId || '';
    }

    async function loadGrades() {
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
                tableBody.innerHTML = '<tr><td colspan="11" class="text-center text-muted">Không xác định được sinh viên. Vui lòng đăng nhập lại.</td></tr>';
                return;
            }

            let apiUrl = `/student/api/${currentStudentId}/enrollmentStudent`;
            if (semesterId) apiUrl += `?semesterId=${semesterId}`;

            const response = await fetch(apiUrl);
            if (!response.ok) throw new Error('Lỗi tải dữ liệu');

            const data = await response.json();
            if (!Array.isArray(data) || data.length === 0) {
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
        } catch (err) {
            console.error(err);
            tableBody.innerHTML = '<tr><td colspan="11" class="text-danger text-center">Lỗi khi tải bảng điểm</td></tr>';
        } finally {
            if (loadingMsg) loadingMsg.style.display = 'none';
        }
    }

    window.loadGrades = loadGrades;

    document.addEventListener('DOMContentLoaded', () => {
        const sem = document.getElementById('semesterFilter');
        if (sem) sem.addEventListener('change', loadGrades);
        loadGrades();
    });
})();