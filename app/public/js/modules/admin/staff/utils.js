// [I18N CONFIG]
const i18n = (window.i18nData && window.i18nData.utils) || {
    status: { active: "Hoạt động", inactive: "Ngừng" },
    gender: { male: "Nam", female: "Nữ", other: "Khác" },
    loading: "Đang tải...",
    errorPrefix: "Lỗi: "
};

export function escapeHtml(text) {
    if (text === null || text === undefined) return '';
    return String(text).replace(/[&<>"']/g, m => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }[m]));
}

export function getStatusBadge(isActive) {
    return isActive
        ? `<span class="status-badge status-active">${i18n.status.active}</span>`
        : `<span class="status-badge status-inactive">${i18n.status.inactive}</span>`;
}

export function getGenderText(gender) {
    switch (gender) {
        case 'male': return i18n.gender.male;
        case 'female': return i18n.gender.female;
        default: return i18n.gender.other;
    }
}

export function showLoading(elementId) {
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="100%" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> ${i18n.loading}</td></tr>`;
}

export function showError(elementId, message) {
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="100%" class="text-center text-danger">${i18n.errorPrefix} ${message}</td></tr>`;
}