/**
 * Timetable Utilities
 * Helper functions for date/time manipulation and data processing
 */

// Get i18n data
export const getI18n = () => window.i18nData || {
    locale: 'en-US',
    allCourses: 'All Courses',
    allClasses: 'All Classes',
    allLecturers: 'All Lecturers',
    daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    noSchedule: 'No schedule for this day',
    today: 'Today'
};

/**
 * Format date to YYYY-MM-DD key
 */
export const getDateKey = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
};

/**
 * Get day of week value (1-7, Monday = 1, Sunday = 7)
 */
export const getDayOfWeekValue = (date) => {
    const day = date.getDay();
    return day === 0 ? 7 : day;
};

/**
 * Convert time string "07:30" to minutes (450)
 */
export const parseTimeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const [h, m] = timeStr.split(':').map(Number);
    return h * 60 + m;
};

/**
 * Format time from minutes to HH:mm
 */
export const formatTimeFromMinutes = (minutes) => {
    const h = Math.floor(minutes / 60);
    const m = minutes % 60;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
};

/**
 * Escape HTML to prevent XSS
 */
export const escapeHtml = (text) => {
    if (!text && text !== 0) return '';
    return String(text).replace(/[&<>"']/g, m => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    }[m]));
};

/**
 * Get schedules for a specific date from schedules object
 */
export const getSchedulesForDate = (date, schedules) => {
    const key = getDateKey(date);
    return schedules[key] || [];
};

/**
 * Find schedule by ID from array
 */
export const getScheduleById = (scheduleId, allSchedules) => {
    return allSchedules.find((schedule) => schedule.schedule_id === Number(scheduleId));
};

/**
 * Build calendar schedules object from all schedules
 * Returns object with date keys mapping to schedule arrays
 */
export const buildCalendarSchedules = (currentDate, allSchedules) => {
    const schedules = {};
    const currentMonth = currentDate.getMonth();
    const currentYear = currentDate.getFullYear();
    const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();

    for (let day = 1; day <= daysInMonth; day += 1) {
        const date = new Date(currentYear, currentMonth, day);
        const dayOfWeek = getDayOfWeekValue(date);
        const dateKey = getDateKey(date);

        const daySchedules = allSchedules.filter((schedule) => {
            const dateStr = dateKey;

            const deletedDates = schedule.deleted_dates || [];
            if (deletedDates.includes(dateStr)) {
                return false;
            }

            const effectiveFromStr = schedule.effective_from;
            const effectiveToStr = schedule.effective_to;

            if (effectiveFromStr && effectiveToStr && effectiveFromStr === effectiveToStr) {
                return dateStr === effectiveFromStr;
            }

            if (schedule.day_of_week !== dayOfWeek) {
                return false;
            }

            if (effectiveFromStr && dateStr < effectiveFromStr) {
                return false;
            }

            if (effectiveToStr && dateStr > effectiveToStr) {
                return false;
            }

            return true;
        });

        if (daySchedules.length > 0) {
            schedules[dateKey] = daySchedules.map((schedule) => ({ ...schedule }));
        }
    }

    return schedules;
};

/**
 * Check if schedule is active on a specific date
 */
export const isScheduleActive = (schedule, dateKey) => {
    const cancelledDates = schedule.cancelled_dates || [];
    const isException = cancelledDates.includes(dateKey);
    return schedule.is_active ? !isException : isException;
};

/**
 * Check if schedule is recurring
 */
export const isRecurringSchedule = (schedule) => {
    return !(schedule.effective_from && schedule.effective_to && 
             schedule.effective_from === schedule.effective_to);
};

/**
 * Get real lecturer ID (considering substitutes and homeroom)
 */
export const getRealLecturerId = (scheduleItem, cachedClasses) => {
    // If specific ID exists -> Use it
    if (scheduleItem.lecturer_id) return String(scheduleItem.lecturer_id);
    
    // If NULL -> Find homeroom lecturer in cachedClasses
    const classInfo = cachedClasses.find(c => c.class_id === scheduleItem.class_id);
    // Return homeroom ID, or 'unknown' if not found
    return classInfo ? String(classInfo.lecturer_id) : 'unknown-' + scheduleItem.class_id;
};

/**
 * Check for schedule conflicts
 */
export const hasConflict = (schedule, otherSchedules, cachedClasses, userRole, myDeptId) => {
    const myLecturerId = getRealLecturerId(schedule, cachedClasses);
    
    return otherSchedules.some(other => {
        if (String(other.schedule_id) === String(schedule.schedule_id)) return false;

        const isTimeOverlap = (
            schedule.startMinutes < other.endMinutes && 
            other.startMinutes < schedule.endMinutes
        );
        if (!isTimeOverlap) return false;

        const isManagerCheck = (userRole === 'assistant' || window.IS_HEAD_LECTURER);

        if (isManagerCheck) {
            // Check Room
            const roomA = (schedule.room || "").trim().toLowerCase();
            const roomB = (other.room || "").trim().toLowerCase();              
            const buildingA = (schedule.building || "").trim().toLowerCase();
            const buildingB = (other.building || "").trim().toLowerCase();

            const isRoomConflict = (
                roomA !== "" && 
                roomB !== "" && 
                roomA === roomB && 
                buildingA === buildingB
            );

            const otherLecturerId = getRealLecturerId(other, cachedClasses);
            const isLecturerConflict = (
                myLecturerId !== 'unknown' && 
                otherLecturerId !== 'unknown' && 
                myLecturerId === otherLecturerId
            );

            return isRoomConflict || isLecturerConflict;
        } else {
            return true;
        }
    });
};

/**
 * Remove duplicate schedules based on time, room, and course
 */
export const removeDuplicateSchedules = (schedules) => {
    const uniqueSchedules = [];
    const seen = new Set();
    
    schedules.forEach(item => {
        const uniqueKey = `${item.start_time}-${item.end_time}-${item.room}-${item.course_name}`;
        if (!seen.has(uniqueKey)) {
            seen.add(uniqueKey);
            uniqueSchedules.push(item);
        }
    });
    
    return uniqueSchedules;
};

/**
 * Get week start date from a given date
 */
export const getWeekStartDate = (date) => {
    const dayOfWeek = date.getDay(); 
    const diff = date.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const startOfWeek = new Date(date);
    startOfWeek.setDate(diff);
    return startOfWeek;
};

/**
 * Get array of dates for the week
 */
export const getWeekDates = (startDate) => {
    const dates = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(startDate);
        d.setDate(startDate.getDate() + i);
        dates.push(d);
    }
    return dates;
};

/**
 * Format date range for display
 */
export const formatDateRange = (startDate, endDate, locale = 'en-US') => {
    const start = startDate.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
    const end = endDate.toLocaleDateString(locale, { month: 'short', day: 'numeric' });
    return `${start} - ${end}, ${endDate.getFullYear()}`;
};

/**
 * Generic request wrapper with JSON handling
 */
export const requestJson = async (url, options = {}) => {
    const response = await apiClient.request(url, options.method || 'GET', options.body ? JSON.parse(options.body) : null);
    let payload = null;
    try {
        payload = await response.json();
    } catch (err) {
        payload = null;
    }

    if (!response.ok) {
        const message = payload?.message || "Request failed";
        throw new Error(message);
    }

    return payload;
};