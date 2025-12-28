

const i18nRaw = (window.i18nData && window.i18nData.utils) || {};
const i18n = {
    status: {
        active: i18nRaw.utils_status_active || "Hoạt động",
        inactive: i18nRaw.utils_status_inactive || "Ngừng"
    },
    loading: i18nRaw.utils_loading || "Đang tải...",
    errorPrefix: i18nRaw.utils_error_prefix || "Lỗi: ",
    courseType: {
        mandatory: i18nRaw.utils_type_mandatory || "Bắt buộc",
        elective: i18nRaw.utils_type_elective || "Tự chọn",
        general: i18nRaw.utils_type_general || "Đại cương"
    },
    level: {
        beginner: i18nRaw.utils_level_beginner || "Cơ bản",
        intermediate: i18nRaw.utils_level_intermediate || "Trung cấp",
        advanced: i18nRaw.utils_level_advanced || "Nâng cao"
    },
    classType: {
        regular: i18nRaw.utils_class_regular || "Thông thường",
        online: i18nRaw.utils_class_online || "Trực tuyến",
        hybrid: i18nRaw.utils_class_hybrid || "Kết hợp"
    },
    classStatus: {
        planning: i18nRaw.utils_status_planning || "Lên kế hoạch",
        open: i18nRaw.utils_status_open || "Mở đăng ký",
        in_progress: i18nRaw.utils_status_in_progress || "Đang học",
        completed: i18nRaw.utils_status_completed || "Hoàn thành",
        cancelled: i18nRaw.utils_status_cancelled || "Đã hủy"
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

export function getCourseTypeBadge(type) {
    const map = {
        'mandatory': `<span class="type-badge type-mandatory">${i18n.courseType.mandatory}</span>`,
        'elective': `<span class="type-badge type-elective">${i18n.courseType.elective}</span>`,
        'general': `<span class="type-badge type-general">${i18n.courseType.general}</span>`
    };
    return map[type] || escapeHtml(type);
}

export function getLevelBadge(level) {
    const map = {
        'beginner': `<span class="level-badge level-beginner">${i18n.level.beginner}</span>`,
        'intermediate': `<span class="level-badge level-intermediate">${i18n.level.intermediate}</span>`,
        'advanced': `<span class="level-badge level-advanced">${i18n.level.advanced}</span>`
    };
    return map[level] || escapeHtml(level);
}

export function getClassTypeBadge(type) {
    const map = {
        'regular': `<span class="class-type-badge class-type-regular">${i18n.classType.regular}</span>`,
        'online': `<span class="class-type-badge class-type-online">${i18n.classType.online}</span>`,
        'hybrid': `<span class="class-type-badge class-type-hybrid">${i18n.classType.hybrid}</span>`
    };
    return map[type] || escapeHtml(type);
}

export function getClassStatusBadge(status) {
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
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="${colspan}" class="text-center"><i class="fa-solid fa-spinner fa-spin"></i> ${i18n.loading}</td></tr>`;
}

export function showError(elementId, message, colspan = 6) {
    const el = document.getElementById(elementId);
    if (el) el.innerHTML = `<tr><td colspan="${colspan}" class="text-center text-red">${i18n.errorPrefix} ${escapeHtml(message)}</td></tr>`;
}