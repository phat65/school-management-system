/**
 * Timetable UI Renderer
 * Handles all UI rendering operations
 */

import * as Utils from './utils.js';

const START_HOUR = 5; // Week view starts at 5 AM

/**
 * Render month calendar view
 */
export const renderMonthCalendar = (currentDate, schedules, selectedDate) => {
    const i18n = Utils.getI18n();
    const currentYear = currentDate.getFullYear();
    const currentMonth = currentDate.getMonth();
    const firstDay = new Date(currentYear, currentMonth, 0);
    const lastDay = new Date(currentYear, currentMonth + 1, 0);
    const totalDays = lastDay.getDate();
    const firstDayIndex = firstDay.getDay();
    const lastDayIndex = lastDay.getDay();

    let datesHTML = "";

    // Previous month days
    for (let i = firstDayIndex; i > 0; i -= 1) {
        const prevDate = new Date(currentYear, currentMonth, 0 - i + 1);
        datesHTML += `<div class="date inactive">${prevDate.getDate()}</div>`;
    }

    // Current month days
    for (let i = 1; i <= totalDays; i += 1) {
        const date = new Date(currentYear, currentMonth, i);
        const activeClass = date.toDateString() === new Date().toDateString() ? "active" : "";
        const daySchedules = Utils.getSchedulesForDate(date, schedules);

        let scheduleClass = "";
        if (daySchedules.length > 0) {
            const dateKey = Utils.getDateKey(date);

            let hasRealActive = false;
            let hasRealCancelled = false;

            daySchedules.forEach(sch => {
                const isActive = Utils.isScheduleActive(sch, dateKey);
                if (isActive) hasRealActive = true;
                else hasRealCancelled = true;
            });

            if (hasRealActive) {
                scheduleClass = "has-schedule";
            } else if (hasRealCancelled) {
                scheduleClass = "has-cancelled";
            }
        }

        datesHTML += `<div class="date ${activeClass} ${scheduleClass}" data-date="${Utils.getDateKey(date)}">${i}</div>`;
    }

    // Next month days
    for (let i = 1; i <= 7 - lastDayIndex; i += 1) {
        const nextDate = new Date(currentYear, currentMonth + 1, i);
        datesHTML += `<div class="date inactive">${nextDate.getDate()}</div>`;
    }

    return datesHTML;
};

/**
 * Render week view grid
 */
export const renderWeekView = (currentDate, allSchedules, cachedClasses, userRole, myDeptId) => {
    const i18n = Utils.getI18n();
    const startOfWeek = Utils.getWeekStartDate(currentDate);
    
    const weekDates = Utils.getWeekDates(startOfWeek);
    const endOfWeek = new Date(weekDates[6]); //weekend = sunday

    // Build header
    let headerHTML = `<div class="week-day-cell empty-corner" style="border-bottom: 1px solid #e0e0e0; background: #f8f9fa;"></div>`;
    
    weekDates.forEach(d => {
        const isToday = d.toDateString() === new Date().toDateString();
        const dayName = i18n.daysShort[d.getDay()];

        headerHTML += `<div class="week-day-cell ${isToday ? 'today' : ''}" style="display: flex; flex-direction: column; justify-content: center; align-items: center; line-height: 1.2; gap: 4px;">
            <span style="font-size: 0.85em; opacity: 0.8; text-transform: uppercase;">${dayName}</span>
            <span style="font-size: 1.2em; font-weight: bold;">${d.getDate()}</span>
        </div>`;
    });

    // Prepare schedule data by column
    const schedulesByDayCol = Array(7).fill(null).map(() => []);

    allSchedules.forEach(sch => {
        weekDates.forEach((date, colIndex) => {
            const dateKey = Utils.getDateKey(date);
            const dayOfW = Utils.getDayOfWeekValue(date);
            
            if ((sch.deleted_dates || []).includes(dateKey)) return;

            let isMatch = false;
            if (sch.effective_from && sch.effective_to && sch.effective_from === sch.effective_to) {
                if (sch.effective_from === dateKey) isMatch = true;
            } else {
                if (sch.day_of_week === dayOfW && 
                    dateKey >= sch.effective_from && 
                    (!sch.effective_to || dateKey <= sch.effective_to)) {
                    isMatch = true;
                }
            }
            
            const isActive = Utils.isScheduleActive(sch, dateKey);

            if (isMatch && isActive) {
                schedulesByDayCol[colIndex].push({
                    ...sch,
                    startMinutes: Utils.parseTimeToMinutes(sch.start_time),
                    endMinutes: Utils.parseTimeToMinutes(sch.end_time)
                });
            }
        });
    });

    // Build grid HTML
    let gridHTML = '';
    const START_HOUR = 5; // Week view starts at 5 AM
    
    schedulesByDayCol.forEach((daySchedules, colIndex) => {
        const uniqueSchedules = Utils.removeDuplicateSchedules(daySchedules);
        uniqueSchedules.sort((a, b) => {
            if (a.startMinutes !== b.startMinutes) return a.startMinutes - b.startMinutes;
            return (b.endMinutes - b.startMinutes) - (a.endMinutes - a.startMinutes);
        });
        const columns = [];
        
        uniqueSchedules.forEach(ev => {
            let placed = false;
            // try to put in existing columns
            for(let i = 0; i < columns.length; i++) {
                const colEvents = columns[i];
                // check if this event overlaps with any other event in this column
                const hasOverlap = colEvents.some(existing => 
                    (ev.startMinutes < existing.endMinutes && ev.endMinutes > existing.startMinutes)
                );
                
                if(!hasOverlap) {
                    colEvents.push(ev);
                    ev.colIndex = i;
                    placed = true;
                    break;
                }
            }
            // if cant put in any column -> create new column
            if(!placed) {
                columns.push([ev]);
                ev.colIndex = columns.length - 1;
            }
        });

        const totalColumns = columns.length > 0 ? columns.length : 1;
        const colWidthPercent = 100 / totalColumns; // width % for event
        let colHTML = '';

        uniqueSchedules.forEach(sch => {
            const isConflict = Utils.hasConflict(sch, uniqueSchedules, cachedClasses, userRole, myDeptId);
            
            const top = (sch.startMinutes - (START_HOUR * 60));
            const height = sch.endMinutes - sch.startMinutes;
            const leftPos = sch.colIndex * colWidthPercent;
            const widthStyle = `calc(${colWidthPercent}% - 4px)`; 
            const leftStyle = `calc(${leftPos}% + 2px)`;

            if (top >= 0) {
                const typeDisplay = sch.schedule_type 
                    ? sch.schedule_type.charAt(0).toUpperCase() + sch.schedule_type.slice(1) 
                    : '';
                
                const timeStr = `${sch.start_time.substring(0, 5)} - ${sch.end_time.substring(0, 5)}`;
                const locationStr = sch.building ? `${sch.room} - ${sch.building}` : sch.room;
                const instructorName = sch.instructor_name || "TBA";
                
                const eventHTML = `
                    <div class="event-block ${isConflict ? 'conflict' : ''}" 
                         style="
                            top: ${top}px; 
                            height: ${height}px; 
                            width: ${widthStyle}; 
                            left: ${leftStyle};
                            transition: z-index 0.1s, transform 0.1s;
                            ${totalColumns > 1 ? 'border: 1px solid rgba(0,0,0,0.1);' : ''}
                         "
                         onmouseenter="this.style.zIndex = '100'; this.style.boxShadow = '0 4px 8px rgba(0,0,0,0.2)';"
                         onmouseleave="this.style.zIndex = ''; this.style.boxShadow = '';"
                         data-schedule-id="${sch.schedule_id}"
                         data-date-key="${Utils.getDateKey(weekDates[colIndex])}"
                         data-is-recurring="${sch.effective_from !== sch.effective_to}">
                        
                        <div style="overflow: hidden; text-overflow: ellipsis; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">
                            <strong>${sch.class_code || ''} - ${sch.course_name}</strong>
                        </div>
                        
                        <span style="font-weight: 700; font-size: 0.65rem; text-transform: uppercase; color: var(--primary-color); display:block; margin-bottom: 2px;">${typeDisplay}</span>
                        
                        <div style="font-size: 0.75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            <span><i class="fa-regular fa-clock"></i> ${timeStr}</span>
                        </div>
                        <div style="font-size: 0.75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            <span><i class="fa-solid fa-location-dot"></i> ${locationStr}</span>
                        </div>
                        <div style="margin-top:auto; font-size: 0.75rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">
                            <i class="fa-solid fa-user"></i> ${instructorName}
                        </div>
                    </div>
                `;
                
                colHTML += eventHTML;
            }
        });

        gridHTML += `<div class="week-col" data-col-index="${colIndex}">${colHTML}</div>`;
    });

    return {
        headerHTML,
        gridHTML,
        weekDates,
        dateRange: Utils.formatDateRange(startOfWeek, endOfWeek, i18n.locale)
    };
};

/**
 * Render schedule detail cards for selected date
 */
export const renderScheduleDetail = (date, schedules, isAssistant, myDeptId) => {
    const i18n = Utils.getI18n();
    const daySchedules = Utils.getSchedulesForDate(date, schedules);

    if (daySchedules.length === 0) {
        return `
            <div class="no-schedule">
                <i class="fa-regular fa-calendar"></i>
                <p>${i18n.noSchedule}</p>
            </div>
        `;
    }

    const currentDateKey = Utils.getDateKey(date);
    let schedulesHTML = "";

    daySchedules.forEach((schedule) => {
        const isEffectiveActive = Utils.isScheduleActive(schedule, currentDateKey);
        const cardClass = isEffectiveActive ? "" : "cancelled";
        const degree = schedule.lecturer_degree ? `${schedule.lecturer_degree}. ` : '';
        const emailStr = schedule.lecturer_email ? ` (${schedule.lecturer_email})` : '';
        const fullName = `${degree}${schedule.instructor_name}${emailStr}`;
        const classDisplay = schedule.class_code 
            ? `${schedule.class_code} - ${schedule.course_name} - ${schedule.class_name}`
            : schedule.course_name;

        let statusBadge = "";
        if (!isEffectiveActive) {
            statusBadge = '<span class="cancelled-badge">CANCELLED</span>';
        } else if (!schedule.is_active && (schedule.cancelled_dates || []).includes(currentDateKey)) {
            statusBadge = '<span class="restored-badge">RESTORED</span>';
        }

        const timeDisplay = `${schedule.start_time.substring(0, 5)} - ${schedule.end_time.substring(0, 5)}`;
        const locationDisplay = schedule.building ? `${schedule.room} - ${schedule.building}` : schedule.room;

        const isOnline = schedule.is_online && schedule.online_meeting_url;
        const locationOrOnlineDisplay = isOnline ?
            `<a href="${schedule.online_meeting_url}" target="_blank" class="online-meeting-link">${schedule.online_meeting_url}</a> <span class="online-badge">ONLINE</span>` :
            locationDisplay;

        const typeLabels = {
            lecture: "Lecture",
            lab: "Lab",
            tutorial: "Tutorial",
            exam: "Exam",
            review: "Review",
        };
        const typeBadge = `<span class="type-badge">${typeLabels[schedule.schedule_type] || schedule.schedule_type}</span>`;

        const isRecurring = Utils.isRecurringSchedule(schedule);
        const recurringBadge = isRecurring ?
            '<span class="recurring-badge"><i class="fa-solid fa-repeat"></i> Recurring</span>' :
            "";

        let actionButtons = '';

        if (isAssistant) {
            const canEdit = myDeptId && schedule.department_id && 
                          (Number(myDeptId) === Number(schedule.department_id));
            const i18n = Utils.getI18n();
            
            if (canEdit) {
                if (isRecurring) {
                    actionButtons = `
                        <button class="btn-edit" onclick="window.timetableManager.handleEditRecurring(${schedule.schedule_id}, '${currentDateKey}')">
                            <i class="fa-solid fa-pen"></i> ${i18n.btn_edit || 'Edit'}
                        </button>
                        
                        <button class="${isEffectiveActive ? 'btn-cancel-schedule' : 'btn-restore'}" 
                                onclick="window.timetableManager.handleCancelRecurring(${schedule.schedule_id}, '${currentDateKey}')">
                            ${isEffectiveActive 
                                ? `<i class="fa-solid fa-ban"></i> ${i18n.btn_cancel || 'Cancel'}` 
                                : `<i class="fa-solid fa-rotate-left"></i> ${i18n.btn_restore || 'Restore'}`}
                        </button>
                        
                        <button class="btn-delete" onclick="window.timetableManager.handleDeleteRecurring(${schedule.schedule_id}, '${currentDateKey}')">
                            <i class="fa-solid fa-trash"></i> ${i18n.btn_delete || 'Delete'}
                        </button>
                    `;
                } else {
                    actionButtons = `
                        <button class="btn-edit" onclick="window.timetableManager.handleEditSchedule(${schedule.schedule_id})">
                            <i class="fa-solid fa-pen"></i> ${i18n.btn_edit || 'Edit'}
                        </button>
                        <button class="${schedule.is_active ? 'btn-cancel-schedule' : 'btn-restore'}" 
                                onclick="window.timetableManager.handleToggleSchedule(${schedule.schedule_id})">
                            ${schedule.is_active 
                                ? `<i class="fa-solid fa-ban"></i> ${i18n.btn_cancel || 'Cancel'}` 
                                : `<i class="fa-solid fa-rotate-left"></i> ${i18n.btn_restore || 'Restore'}`}
                        </button>
                        <button class="btn-delete" onclick="window.timetableManager.handleDeleteSchedule(${schedule.schedule_id})">
                            <i class="fa-solid fa-trash"></i> ${i18n.btn_delete || 'Delete'}
                        </button>
                    `;
                }
            }
        }

        schedulesHTML += `
            <div class="schedule-card ${cardClass}">
                <h4>${classDisplay}${typeBadge}${recurringBadge}${statusBadge}</h4>
                <div class="schedule-info">
                    <div class="info-item">
                        <i class="fa-regular fa-clock"></i>
                        <span>${timeDisplay}</span>
                    </div>
                    <div class="info-item">
                        <i class="fa-solid fa-location-dot"></i>
                        <span>${locationOrOnlineDisplay}</span>
                    </div>
                    <div class="info-item">
                        <i class="fa-solid fa-user"></i>
                        <span>${fullName}</span>
                    </div>
                    
                    ${schedule.notes ? `
                    <div class="info-item">
                        <i class="fa-regular fa-note-sticky" style="margin-top: 3px;"></i>
                        <span>${schedule.notes}</span>
                    </div>
                    ` : ""}

                    ${isRecurring ? `
                    <div class="info-item date-range-info">
                        <i class="fa-solid fa-calendar-days"></i>
                        <span>${schedule.effective_from} --> ${schedule.effective_to}</span>
                    </div>
                    ` : ""}
                </div>
                ${actionButtons ? `<div class="schedule-actions">${actionButtons}</div>` : ''}
            </div>
        `;
    });

    return schedulesHTML;
};

/**
 * Render class options for select dropdowns
 */
export const renderClassOptions = (classes, filterByCourseCode = null) => {
    const i18n = Utils.getI18n();
    let optionsHTML = '<option value="">-- Select a class --</option>';
    
    const filteredList = classes
        .filter(cls => cls.class_status !== 'completed' && cls.class_status !== 'cancelled')
        .filter(cls => !filterByCourseCode || (cls.course && cls.course.course_code === filterByCourseCode));

    filteredList.forEach(cls => {
        const courseName = cls.course ? cls.course.course_name : '';
        optionsHTML += `<option value="${cls.class_id}" data-default-lecturer="${cls.lecturer_id}">
            ${cls.class_code} - ${courseName} - ${cls.class_name}
        </option>`;
    });
    
    return optionsHTML;
};

/**
 * Render class filter options
 */
export const renderClassFilterOptions = (classes, filterByCourseCode = null) => {
    const i18n = Utils.getI18n();
    let filterHTML = `<option value="">${i18n.allClasses}</option>`;
    
    const filteredList = classes
        .filter(cls => cls.class_status !== 'completed' && cls.class_status !== 'cancelled')
        .filter(cls => !filterByCourseCode || (cls.course && cls.course.course_code === filterByCourseCode));

    filteredList.forEach(cls => {
        const courseName = cls.course ? cls.course.course_name : '';
        const code = cls.class_code || '';
        const name = cls.class_name || '';
        
        filterHTML += `<option value="${cls.class_id}">
            ${code} - ${courseName} - ${name}
        </option>`;
    });
    
    return filterHTML;
};

/**
 * Render course filter options
 */
export const renderCourseFilterOptions = (classes) => {
    const i18n = Utils.getI18n();
    const courseMap = new Map();
    const uniqueCourses = [];

    classes.forEach(cls => {
        if (cls.course && cls.course.course_code && !courseMap.has(cls.course.course_code)) {
            courseMap.set(cls.course.course_code, true);
            uniqueCourses.push({
                code: cls.course.course_code,
                name: cls.course.course_name
            });
        }
    });
    
    uniqueCourses.sort((a, b) => a.code.localeCompare(b.code));

    let courseHTML = `<option value="">${i18n.allCourses}</option>`;
    uniqueCourses.forEach(c => {
        courseHTML += `<option value="${c.code}">${c.code} - ${c.name}</option>`;
    });
    
    return courseHTML;
};

/**
 * Render lecturer options for modal
 */
export const renderLecturerOptions = (lecturers) => {
    let optionsHTML = '';
    
    lecturers.forEach(lec => {
        const role = lec.is_primary ? 'Primary Lecturer' : 'Lecturer';
        const selected = lec.is_primary ? 'selected' : '';
        optionsHTML += `<option value="${lec.user_id}" ${selected}>${lec.name} (${lec.lecturer_code}) - ${role}</option>`;
    });
    
    return optionsHTML;
};

/**
 * Render lecturer filter options
 */
export const renderLecturerFilterOptions = (lecturers) => {
    const i18n = Utils.getI18n();
    let filterHtml = `<option value="">${i18n.allLecturers}</option>`;
    
    lecturers.forEach(lec => {
        const name = lec.user ? lec.user.full_name : lec.lecturer_code;
        filterHtml += `<option value="${lec.user_id}">${name} (${lec.lecturer_code})</option>`;
    });
    
    return filterHtml;
};

/**
 * Show loading message
 */
export const showLoading = () => {
    return `
        <div class="no-schedule">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <p>Loading calendar...</p>
        </div>
    `;
};

/**
 * Show status message
 */
export const showStatusMessage = (message, icon = "fa-regular fa-calendar") => {
    return `
        <div class="no-schedule">
            <i class="${icon}"></i>
            <p>${message}</p>
        </div>
    `;
};

/**
 * Show toast notification using global showToast
 */
export const showNotification = (message, type = 'info') => {
    if (window.showToast) {
        window.showToast(type, message);
    } else {
        console.log(`[Notification] ${message}`);
    }
};