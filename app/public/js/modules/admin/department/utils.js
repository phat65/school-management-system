// [I18N CONFIG]
const i18n = (window.i18nData && window.i18nData.utils) || {
    status: { active: "Hoạt động", inactive: "Ngừng" },
    loading: "Đang tải...",
    errorPrefix: "Lỗi: ",
    degree: {
        bachelor: "Cử nhân",
        master: "Thạc sĩ",
        phd: "Tiến sĩ",
        doctoral: "Tiến sĩ"
    }
};

export function escapeHtml(text) {
    if (!text && text !== 0) return '';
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

export function showLoading(elementId, colspan = 10) {
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="${colspan}" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> ${i18n.loading}</td></tr>`;
}

export function showError(elementId, message, colspan = 10) {
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="${colspan}" class="text-center text-red">${i18n.errorPrefix} ${message}</td></tr>`;
}

export const DEGREE_MAP = {
    'Bachelor': i18n.degree.bachelor, 'bachelor': i18n.degree.bachelor,
    'Master': i18n.degree.master,   'master': i18n.degree.master,
    'PhD': i18n.degree.phd,      'doctoral': i18n.degree.doctoral
};