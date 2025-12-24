// [I18N CONFIG] - Helper lấy cấu hình
const getI18n = () => (window.i18nData && window.i18nData.utils) || {
    status: { active: "Hoạt động", inactive: "Ngừng" },
    courseType: { mandatory: "Bắt buộc", elective: "Tự chọn", general: "Đại cương" },
    level: { beginner: "Cơ bản", intermediate: "Trung cấp", advanced: "Nâng cao" },
    classType: { regular: "Thông thường", online: "Trực tuyến", hybrid: "Kết hợp" },
    classStatus: { 
        planning: "Lên kế hoạch", 
        open: "Mở đăng ký", 
        in_progress: "Đang học", 
        completed: "Hoàn thành", 
        cancelled: "Đã hủy" 
    },
    loading: "Đang tải...",
    errorPrefix: "Lỗi: "
};

export function escapeHtml(text) {
    if (!text && text !== 0) return '';
    return String(text).replace(/[&<>"']/g, m => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'
    }[m]));
}

export function getStatusBadge(isActive) {
    const i18n = getI18n();
    return isActive 
        ? `<span class="status-badge status-active">${i18n.status.active}</span>`
        : `<span class="status-badge status-inactive">${i18n.status.inactive}</span>`;
}

export function getCourseTypeBadge(type) {
    const i18n = getI18n();
    const map = {
        'mandatory': `<span class="type-badge type-mandatory">${i18n.courseType.mandatory}</span>`,
        'elective': `<span class="type-badge type-elective">${i18n.courseType.elective}</span>`,
        'general': `<span class="type-badge type-general">${i18n.courseType.general}</span>`
    };
    return map[type] || escapeHtml(type);
}

export function getLevelBadge(level) {
    const i18n = getI18n();
    const map = {
        'beginner': `<span class="level-badge level-beginner">${i18n.level.beginner}</span>`,
        'intermediate': `<span class="level-badge level-intermediate">${i18n.level.intermediate}</span>`,
        'advanced': `<span class="level-badge level-advanced">${i18n.level.advanced}</span>`
    };
    return map[level] || escapeHtml(level);
}

export function getClassTypeBadge(type) {
    const i18n = getI18n();
    const map = {
        'regular': `<span class="class-type-badge class-type-regular">${i18n.classType.regular}</span>`,
        'online': `<span class="class-type-badge class-type-online">${i18n.classType.online}</span>`,
        'hybrid': `<span class="class-type-badge class-type-hybrid">${i18n.classType.hybrid}</span>`
    };
    return map[type] || escapeHtml(type);
}

export function getClassStatusBadge(status) {
    const i18n = getI18n();
    const map = {
        'planning': `<span class="class-status-badge class-status-planning">${i18n.classStatus.planning}</span>`,
        'open': `<span class="class-status-badge class-status-open">${i18n.classStatus.open}</span>`,
        'in_progress': `<span class="class-status-badge class-status-in_progress">${i18n.classStatus.in_progress}</span>`,
        'completed': `<span class="class-status-badge class-status-completed">${i18n.classStatus.completed}</span>`,
        'cancelled': `<span class="class-status-badge class-status-cancelled">${i18n.classStatus.cancelled}</span>`
    };
    return map[status] || escapeHtml(status);
}

export function showLoading(elementId, colspan = 6) {
    const i18n = getI18n();
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="${colspan}" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> ${i18n.loading}</td></tr>`;
}

export function showError(elementId, message, colspan = 6) {
    const i18n = getI18n();
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="${colspan}" class="text-center text-red">${i18n.errorPrefix} ${escapeHtml(message)}</td></tr>`;
}