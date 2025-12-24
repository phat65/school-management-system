import * as Utils from './utils.js';

// [I18N CONFIG]
const getI18n = () => (window.i18nData && window.i18nData.results) || {
    messages: { empty: "Chưa có dữ liệu" },
    headers: {
        code: "Mã môn", name: "Tên môn", credits: "TC", lecturer: "Giảng viên",
        type: "Loại", attendance: "Điểm danh", midterm: "Giữa kì",
        final: "Cuối kì", total: "Tổng kết", letter: "Chữ",
        gpa: "GPA", result: "Kết quả"
    },
    ranking: {
        excellent: "Xuất sắc", veryGood: "Giỏi", good: "Khá", average: "TB"
    },
    status: { pass: "Đậu", fail: "Trượt" }
};

export const ResultsUI = {
    renderEmptyState: (container, message = null, icon = 'fa-file-alt') => {
        const i18n = getI18n();
        const msg = message || i18n.messages.empty;
        container.innerHTML = `<div class="empty-state"><i class="fas ${icon}"></i><p>${msg}</p></div>`;
    },

    renderSemesterGroup: (code, group) => {
        const i18n = getI18n();
        const rows = group.courses.map(item => {
            const { course: c = {}, lecturer: l = {}, grades: g = {}, attendance: a = {} } = item;

            const attendanceVal = a.rate ? parseInt(a.rate) : 0;
            let progressClass = 'progress-low';
            if (attendanceVal >= 80) progressClass = 'progress-high';
            else if (attendanceVal >= 50) progressClass = 'progress-medium';

            const passBadge = g.passed === true 
                ? `<span class="badge bg-success">${i18n.status.pass}</span>` 
                : (g.passed === false ? `<span class="badge bg-danger">${i18n.status.fail}</span>` : '-');

            return `
                <tr>
                    <td><strong>${c.course_code || '-'}</strong></td>
                    <td>${c.course_name || '-'}</td>
                    <td>${c.credits ?? '-'}</td>
                    <td>${l.name || '-'}</td>
                    <td>${Utils.getBadge(item.enrollment_type)}</td>
                    
                    <td>
                        <div class="attendance-cell">
                            <div class="progress-track" title="Rate: ${attendanceVal}%">
                                <div class="progress-fill ${progressClass}" style="width: ${attendanceVal}%"></div>
                            </div>
                            <span class="attendance-text">${attendanceVal}%</span>
                        </div>
                    </td>

                    <td>${Utils.formatNum(g.midterm)}</td>
                    <td>${Utils.formatNum(g.final)}</td>
                    <td>${Utils.formatNum(g.total)}</td>
                    <td class="${Utils.getGradeClass(g.letter)}">${g.letter || '-'}</td>
                    <td>${Utils.formatNum(g.gpa)}</td>
                    <td>${passBadge}</td>
                </tr>`;
        }).join('');

        return `
            <div class="semester-group">
                <div class="semester-header" onclick="this.classList.toggle('collapsed'); this.nextElementSibling.classList.toggle('collapsed');">
                    <h5>${group.info.semester_name || code}</h5>
                    <i class="fas fa-chevron-down semester-toggle"></i>
                </div>
                <div class="semester-body">
                    <div class="table-responsive">
                        <table class="table table-hover grades-table">
                            <thead>
                                <tr>
                                    <th style="width: 8%">${i18n.headers.code}</th>
                                    <th style="width: 20%">${i18n.headers.name}</th> 
                                    <th style="width: 5%">${i18n.headers.credits}</th>
                                    <th style="width: 12%">${i18n.headers.lecturer}</th>
                                    <th style="width: 9%">${i18n.headers.type}</th>
                                    <th style="width: 12%">${i18n.headers.attendance}</th> 
                                    <th style="width: 5%">${i18n.headers.midterm}</th>
                                    <th style="width: 5%">${i18n.headers.final}</th>
                                    <th style="width: 5%">${i18n.headers.total}</th>
                                    <th style="width: 5%">${i18n.headers.letter}</th>
                                    <th style="width: 5%">${i18n.headers.gpa}</th>
                                    <th style="width: 8%">${i18n.headers.result}</th>           
                                </tr>
                            </thead>
                            <tbody>${rows}</tbody>
                        </table>
                    </div>
                </div>
            </div>`;
    },

    renderStats: (data, summaryEl) => {
        if (!summaryEl) return;
        summaryEl.style.display = 'flex';
        const i18n = getI18n();

        const stats = Utils.calculateStats(data);
        const avgGPA = stats.gpaCount ? (stats.gpaSum / stats.gpaCount) : 0;
        const passRate = stats.resultCount ? (stats.passed / stats.resultCount * 100) : 0;

        const setText = (id, val) => {
            const el = document.getElementById(id);
            if(el) el.textContent = val;
        };

        setText('totalCourses', stats.total);
        setText('totalCredits', stats.credits);
        setText('avgGPA', avgGPA.toFixed(2));
        setText('passRate', passRate.toFixed(0) + '%');
        
        const elRanking = document.getElementById('rankingLevel');
        if(elRanking) {
            let rankText = i18n.ranking.average;
            if (avgGPA >= 3.6) rankText = i18n.ranking.excellent;
            else if (avgGPA >= 3.2) rankText = i18n.ranking.veryGood;
            else if (avgGPA >= 2.5) rankText = i18n.ranking.good;
            
            elRanking.textContent = rankText;
        }
    },

    populateFilter: (filterEl, data) => {
        if (!filterEl || filterEl.options.length > 1) return;
        const semesters = new Map();
        data.forEach(d => d.semester && semesters.set(d.semester.semester_id, d.semester));
        
        [...semesters.values()]
            .sort((a, b) => (b.academic_year || '').localeCompare(a.academic_year || ''))
            .forEach(s => filterEl.add(new Option(s.semester_name, s.semester_id)));
    }
};