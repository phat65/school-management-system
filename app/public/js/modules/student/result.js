(function () {
    if (window.__JS_RESULT_LOADED__) return;
    window.__JS_RESULT_LOADED__ = true;

    // --- State & Config ---
    let state = {
        allData: [],
        isLoading: false
    };

    const DOM = {
        content: document.getElementById('gradesContent'),
        summary: document.getElementById('summarySection'),
        filter: document.getElementById('semesterFilter'),
        loading: document.getElementById('loadingMsg')
    };

    // --- Helpers ---
    const formatNum = (num) => (num != null && num !== '') ? Number(num).toFixed(2) : '-';
    
    const getBadge = (type) => {
        const map = {
            'normal': { t: 'Bình thường', c: 'badge-normal' },
            'retake': { t: 'Học lại', c: 'badge-retake' },
            'improve': { t: 'Cải thiện', c: 'badge-improve' }
        };
        const b = map[type] || map['normal'];
        return `<span class="enrollment-badge ${b.c}">${b.t}</span>`;
    };

    const getGradeClass = (l) => l ? `grade-${l.replace('+','-plus').replace('-','-minus')}` : '';
    
    const renderAttendance = (rate) => {
        if (rate == null || rate === '') return '-';
        const r = Number(rate);
        const colorClass = r >= 80 ? 'high' : (r >= 60 ? 'medium' : 'low');
        return `
            <div class="attendance-progress">
                <div class="progress-bar-custom">
                    <div class="progress-fill ${colorClass}" style="width: ${r}%"></div>
                </div>
                <span class="attendance-text">${r.toFixed(0)}%</span>
            </div>`;
    };

    // --- Core Render Logic ---
    const renderRow = (item) => {
        const { course: c = {}, lecturer: l = {}, grades: g = {}, attendance: a = {} } = item;
        return `
            <tr>
                <td><strong>${c.course_code || '-'}</strong></td>
                <td>${c.course_name || '-'}</td>
                <td>${c.credits ?? '-'}</td>
                <td>${l.name || '-'}</td>
                <td>${getBadge(item.enrollment_type)}</td>
                <td>${formatNum(g.midterm)}</td>
                <td>${formatNum(g.final)}</td>
                <td>${formatNum(g.total)}</td>
                <td class="${getGradeClass(g.letter)}">${g.letter || '-'}</td>
                <td>${formatNum(g.gpa)}</td>
                <td>${g.passed === true ? '<span class="badge bg-success">Đậu</span>' : (g.passed === false ? '<span class="badge bg-danger">Trượt</span>' : '-')}</td>
                <td>${renderAttendance(a.rate)}</td>
            </tr>`;
    };

    const renderSemester = (code, group) => `
        <div class="semester-group">
            <div class="semester-header" onclick="this.classList.toggle('collapsed'); this.nextElementSibling.classList.toggle('collapsed');">
                <h5>${group.info.semester_name || 'Học kỳ'}</h5>
                <i class="fas fa-chevron-down semester-toggle"></i>
            </div>
            <div class="semester-body">
                <div class="table-responsive">
                    <table class="table table-hover grades-table">
                        <thead>
                            <tr>
                                <th style="width: 8%">Mã môn</th>
                                <th style="width: 20%">Tên môn</th> 
                                <th style="width: 5%">TC</th>
                                <th style="width: 12%">Giảng viên</th>
                                <th style="width: 9%">Loại</th>
                                <th style="width: 5%">GK</th>
                                <th style="width: 5%">CK</th>
                                <th style="width: 5%">TK</th>
                                <th style="width: 5%">Chữ</th>
                                <th style="width: 5%">GPA</th>
                                <th style="width: 8%">KQ</th>
                                <th style="width: 10%">D.Danh</th>
                            </tr>
                        </thead>
                        <tbody>${group.courses.map(renderRow).join('')}</tbody>
                    </table>
                </div>
            </div>
        </div>`;

    const updateStats = (data) => {
        if (!DOM.summary) return;
        DOM.summary.style.display = 'flex';

        const stats = data.reduce((acc, item) => {
            acc.total++;
            acc.credits += (item.course?.credits || 0);
            if (item.grades?.gpa != null) {
                acc.gpaSum += Number(item.grades.gpa);
                acc.gpaCount++;
            }
            if (item.grades?.passed === true) acc.passed++;
            if (item.grades?.passed != null) acc.resultCount++;
            return acc;
        }, { total: 0, credits: 0, gpaSum: 0, gpaCount: 0, passed: 0, resultCount: 0 });

        const avgGPA = stats.gpaCount ? (stats.gpaSum / stats.gpaCount) : 0;
        const passRate = stats.resultCount ? (stats.passed / stats.resultCount * 100) : 0;

        document.getElementById('totalCourses').textContent = stats.total;
        document.getElementById('totalCredits').textContent = stats.credits;
        document.getElementById('avgGPA').textContent = avgGPA.toFixed(2);
        
        const elRanking = document.getElementById('rankingLevel');
        if(elRanking) elRanking.textContent = avgGPA >= 3.6 ? 'Xuất sắc' : (avgGPA >= 3.2 ? 'Giỏi' : (avgGPA >= 2.5 ? 'Khá' : 'TB'));
    };

    const renderMain = (data) => {
        if (!data?.length) {
            DOM.content.innerHTML = '<div class="empty-state"><i class="fas fa-file-alt"></i><p>Chưa có dữ liệu</p></div>';
            if(DOM.summary) DOM.summary.style.display = 'none';
            return;
        }

        // Group & Sort
        const grouped = data.reduce((acc, item) => {
            const code = item.semester?.semester_code || 'unknown';
            if (!acc[code]) acc[code] = { info: item.semester || {}, courses: [] };
            acc[code].courses.push(item);
            return acc;
        }, {});

        const sortedHTML = Object.entries(grouped)
            .sort((a, b) => (b[1].info.academic_year || '').localeCompare(a[1].info.academic_year || ''))
            .map(([code, group]) => renderSemester(code, group))
            .join('');

        DOM.content.innerHTML = sortedHTML;
        updateStats(data);
    };

    const populateFilter = (data) => {
        if (!DOM.filter || DOM.filter.options.length > 1) return;
        const semesters = new Map();
        data.forEach(d => d.semester && semesters.set(d.semester.semester_id, d.semester));
        
        [...semesters.values()]
            .sort((a, b) => (b.academic_year || '').localeCompare(a.academic_year || ''))
            .forEach(s => DOM.filter.add(new Option(s.semester_name, s.semester_id)));
    };

    // --- Main Actions ---
    async function loadData() {
        if (state.isLoading) return;
        const studentId = window.__APP__?.currentStudentId || window.currentStudentId || document.body.dataset.currentStudentId;
        const semId = DOM.filter?.value || '';

        if (!studentId) {
            DOM.content.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Lỗi ID sinh viên</p></div>';
            return;
        }

        state.isLoading = true;
        DOM.loading.style.display = 'block';
        DOM.content.innerHTML = '';

        try {
            const res = await fetch(`/student/api/${studentId}/enrollmentStudent${semId ? `?semesterId=${semId}` : ''}`);
            const json = await res.json();
            if (!res.ok) throw new Error(json.message);

            const data = json.data || json;
            if (!state.allData.length) state.allData = data; // Cache initial load
            if (!semId) populateFilter(data);

            renderMain(data);
        } catch (err) {
            console.error(err);
            DOM.content.innerHTML = `<div class="empty-state"><i class="fas fa-bug"></i><p>${err.message || 'Lỗi tải dữ liệu'}</p></div>`;
        } finally {
            state.isLoading = false;
            DOM.loading.style.display = 'none';
        }
    }

    // --- Init ---
    const init = () => {
        if (DOM.filter) DOM.filter.addEventListener('change', loadData);
        
        // Auto load check for tabs
        const checkTab = () => {
            if (document.getElementById('study_result_content')?.classList.contains('active')) setTimeout(loadData, 50);
        };
        
        document.addEventListener('click', e => {
            if (e.target.closest('[data-target="study_result_content"]')) checkTab();
        });
        
        checkTab(); // Initial check
    };

    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
    else init();

    window.loadGrades = loadData; // Export
})();