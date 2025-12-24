// [I18N CONFIG]
const getI18n = () => (window.i18nData && window.i18nData.utils) || {
    enrollmentTypes: {
        regular: "Học lần đầu",
        retake: "Học lại",
        improvement: "Cải thiện"
    }
};

export const ENROLLMENT_CLASSES = {
    'regular': 'badge-normal',
    'retake': 'badge-retake',
    'improvement': 'badge-improve'
};

export function formatNum(num) {
    return (num != null && num !== '') ? Number(num).toFixed(2) : '-';
}

export function getBadge(type) {
    const i18n = getI18n();
    // Lấy text từ cấu hình, fallback về regular nếu không tìm thấy
    const text = i18n.enrollmentTypes[type] || i18n.enrollmentTypes['regular'];
    const className = ENROLLMENT_CLASSES[type] || ENROLLMENT_CLASSES['regular'];
    
    return `<span class="enrollment-badge ${className}">${text}</span>`;
}

export function getGradeClass(letter) {
    if (!letter) return '';
    return `grade-${letter.replace('+', '-plus')}`;
}

export function renderAttendance(rate) {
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
}

export function calculateStats(data) {
    return data.reduce((acc, item) => {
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
}

export function showLoading(element) {
    if (element) element.style.display = 'block';
}

export function hideLoading(element) {
    if (element) element.style.display = 'none';
}