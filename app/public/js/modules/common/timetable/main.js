/**
 * Timetable Main Module
 * Core logic, state management, and event handling
 */

import { TimetableAPI } from './api.service.js';
import * as TimetableUI from './ui.renderer.js';
import * as Utils from './utils.js';

// DOM Elements
const elements = {
    monthYearElement: document.getElementById("monthYear"),
    datesElement: document.getElementById("dates"),
    prevBtn: document.getElementById("prevBtn"),
    nextBtn: document.getElementById("nextBtn"),
    refreshScheduleBtn: document.getElementById("refreshScheduleBtn"),
    addScheduleBtn: document.getElementById("addScheduleBtn"),
    todayBtn: document.getElementById("todayBtn"),
    monthPicker: document.getElementById("monthPicker"),
    pickerYearDisplay: document.getElementById("pickerYearDisplay"),
    pickerPrevYear: document.getElementById("pickerPrevYear"),
    pickerNextYear: document.getElementById("pickerNextYear"),
    monthItems: document.querySelectorAll(".month-item"),
    viewMonthBtn: document.getElementById("viewMonthBtn"),
    viewWeekBtn: document.getElementById("viewWeekBtn"),
    monthViewContainer: document.getElementById("monthViewContainer"),
    weekViewContainer: document.getElementById("weekViewContainer"),
    weekHeader: document.getElementById("weekHeader"),
    weekGrid: document.getElementById("weekGrid"),
    mainContainer: document.querySelector('.main-container'),
    selectedDateElement: document.getElementById("selectedDate"),
    scheduleListElement: document.getElementById("scheduleList"),
    modal: document.getElementById("scheduleModal"),
    modalTitle: document.getElementById("modalTitle"),
    scheduleForm: document.getElementById("scheduleForm"),
    closeModalBtn: document.getElementById("closeModal"),
    cancelBtn: document.getElementById("cancelBtn"),
    saveBtn: document.getElementById("saveBtn"),
    actionModal: document.getElementById("actionModal"),
    actionModalTitle: document.getElementById("actionModalTitle"),
    actionModalMessage: document.getElementById("actionModalMessage"),
    actionThisDay: document.getElementById("actionThisDay"),
    actionAllDays: document.getElementById("actionAllDays"),
    closeActionModal: document.getElementById("closeActionModal"),
    classSelect: document.getElementById("classSelect"),
    lecturerSelect: document.getElementById("lecturerSelect"),
    roomInput: document.getElementById("scheduleRoom"),
    buildingInput: document.getElementById("scheduleBuilding"),
    campusInput: document.getElementById("scheduleCampus"),
    scheduleTypeInput: document.getElementById("scheduleType"),
    startTimeInput: document.getElementById("scheduleStartTime"),
    endTimeInput: document.getElementById("scheduleEndTime"),
    isRecurringCheckbox: document.getElementById("isRecurring"),
    recurringOptions: document.getElementById("recurringOptions"),
    singleDateInfo: document.getElementById("singleDateInfo"),
    selectedDateText: document.getElementById("selectedDateText"),
    effectiveFromInput: document.getElementById("effectiveFrom"),
    effectiveToInput: document.getElementById("effectiveTo"),
    dayOfWeekSelect: document.getElementById("dayOfWeek"),
    isOnlineCheckbox: document.getElementById("isOnline"),
    onlineMeetingUrlInput: document.getElementById("onlineMeetingUrl"),
    onlineUrlGroup: document.getElementById("onlineUrlGroup"),
    notesInput: document.getElementById("scheduleNotes"),
    classFilterSelect: document.getElementById("classFilterSelect"),
    courseFilterSelect: document.getElementById("courseFilterSelect"),
    lecturerFilterSelect: document.getElementById("lecturerFilterSelect")
};

// Application State
const state = {
    currentDate: new Date(),
    selectedDate: new Date(),
    schedules: {},
    allSchedules: [],
    cachedClasses: [],
    cachedLecturers: [],
    isLoadingSchedules: false,
    editingScheduleId: null,
    editingOccurrenceDate: null,
    pendingAction: null,
    pendingSchedule: null,
    pendingDateKey: null,
    pickerCurrentYear: new Date().getFullYear(),
    currentView: 'week',
    userRole: window.USER_ROLE || 'student',
    isAssistant: window.USER_ROLE === 'assistant',
    myDeptId: window.MY_DEPT_ID ? Number(window.MY_DEPT_ID) : null
};

/* ========== VIEW MANAGEMENT ========== */

const switchView = async (view) => {
    state.currentView = view;
    const i18n = Utils.getI18n();
    
    const controlsContainer = document.querySelector('.timetable-controls');

    if (view === 'month') {
        elements.viewMonthBtn?.classList.add("active");
        elements.viewWeekBtn?.classList.remove("active");
        
        if (elements.monthViewContainer) elements.monthViewContainer.style.display = "block";
        if (elements.weekViewContainer) elements.weekViewContainer.style.display = "none";
        
        if (elements.mainContainer) elements.mainContainer.classList.remove('full-week-mode');
        if (controlsContainer) controlsContainer.classList.remove('full-width');

        const monthYearString = state.currentDate.toLocaleDateString(i18n.locale, { 
            month: "long", 
            year: "numeric" 
        });
        if (elements.monthYearElement) elements.monthYearElement.textContent = monthYearString;
        
        const detailPanel = document.querySelector('.schedule-detail');
        if (detailPanel) detailPanel.style.display = '';

        await refreshSchedules();
    } else {
        elements.viewWeekBtn?.classList.add("active");
        elements.viewMonthBtn?.classList.remove("active");
        
        if (elements.monthViewContainer) elements.monthViewContainer.style.display = "none";
        if (elements.weekViewContainer) elements.weekViewContainer.style.display = "flex";
        
        if (elements.mainContainer) elements.mainContainer.classList.add('full-week-mode');
        if (controlsContainer) controlsContainer.classList.add('full-width');
        
        await refreshSchedules();
    }
};

const renderWeekView = () => {
    const weekData = TimetableUI.renderWeekView(
        state.currentDate,
        state.allSchedules,
        state.cachedClasses,
        state.userRole,
        state.myDeptId
    );

    if (elements.monthYearElement) {
        elements.monthYearElement.textContent = weekData.dateRange;
    }
    if (elements.weekHeader) {
        elements.weekHeader.innerHTML = weekData.headerHTML;
    }
    if (elements.weekGrid) {
        elements.weekGrid.innerHTML = weekData.gridHTML;
    }

    attachWeekViewHandlers(weekData.weekDates);
};

const attachWeekViewHandlers = (weekDates) => {
    // Click handlers for event blocks
    const eventBlocks = elements.weekGrid?.querySelectorAll('.event-block');
    eventBlocks?.forEach(block => {
        block.onclick = (e) => {
            e.stopPropagation();
            const scheduleId = parseInt(block.dataset.scheduleId);
            const dateKey = block.dataset.dateKey;
            const isRecurring = block.dataset.isRecurring === 'true';
            
            const schedule = Utils.getScheduleById(scheduleId, state.allSchedules);
            if (!schedule) return;

            const scheduleDeptId = schedule.department_id ? Number(schedule.department_id) : null;
            const isMyDepartment = (state.myDeptId && scheduleDeptId && state.myDeptId === scheduleDeptId);
            
            if (state.isAssistant && isMyDepartment) {
                if (isRecurring) {
                    openModal(true, schedule, dateKey);
                } else {
                    handleEditSchedule(scheduleId);
                }
            } else {
                const i18n = Utils.getI18n();
                const timeStr = `${schedule.start_time.substring(0, 5)} - ${schedule.end_time.substring(0, 5)}`;
                const instructorName = schedule.instructor_name || "TBA";
                
                // Use ConfirmModal for better UI/UX
                if (typeof ConfirmModal !== 'undefined' && ConfirmModal.show) {
                    const classLabel = i18n.schedule_details_class || 'Class:';
                    const timeLabel = i18n.schedule_details_time || 'Time:';
                    const roomLabel = i18n.schedule_details_room || 'Room:';
                    const buildingLabel = i18n.schedule_details_building || 'Building:';
                    const lecturerLabel = i18n.schedule_details_lecturer || 'Lecturer:';
                    const locationStr = schedule.building ? `${schedule.room} - ${schedule.building}` : schedule.room;
                    const modalContent = `<strong>${classLabel}</strong> ${schedule.course_name}<br><strong>${timeLabel}</strong> ${timeStr}<br><strong>${roomLabel}</strong> ${locationStr}<br><strong>${lecturerLabel}</strong> ${instructorName}`;
                    const title = i18n.schedule_details_title || 'Schedule Details';
                    ConfirmModal.show(
                        modalContent,
                        () => {},
                        'Close',
                        title,
                        false // Hide close button
                    );
                } else {
                    alert(`Class: ${schedule.course_name}\nTime: ${timeStr}\nRoom: ${schedule.room}\nLecturer: ${instructorName}`);
                }
            }
        };
    });

    // Click handlers for week columns (add schedule)
    if (state.isAssistant) {
        const cols = elements.weekGrid?.querySelectorAll('.week-col');
        cols?.forEach((col, index) => {
            col.onclick = (e) => {
                if (e.target.classList.contains('event-block')) return;
                
                const clickedDate = weekDates[index];
                const dateKey = Utils.getDateKey(clickedDate);

                const rect = col.getBoundingClientRect();
                const clickY = e.clientY - rect.top;
                const colHeight = rect.height;
                
                const START_HOUR = 5;
                const MINUTES_IN_DAY = 24 * 60;
                const clickedMinutes = (clickY / colHeight) * MINUTES_IN_DAY + (START_HOUR * 60);
                const roundedMinutes = Math.floor(clickedMinutes / 30) * 30;

                const startH = Math.floor(roundedMinutes / 60);
                const startM = roundedMinutes % 60;
                const endMinutesTotal = roundedMinutes + 60;
                const endH = Math.floor(endMinutesTotal / 60);
                const endM = endMinutesTotal % 60;

                const startTimeStr = Utils.formatTimeFromMinutes(roundedMinutes);
                const endTimeStr = Utils.formatTimeFromMinutes(endMinutesTotal);

                openModal(false);

                if (elements.effectiveFromInput) elements.effectiveFromInput.value = dateKey;
                if (elements.effectiveToInput) elements.effectiveToInput.value = dateKey;
                if (elements.startTimeInput) elements.startTimeInput.value = startTimeStr;
                if (elements.endTimeInput) elements.endTimeInput.value = endTimeStr;
                if (elements.dayOfWeekSelect) elements.dayOfWeekSelect.value = Utils.getDayOfWeekValue(clickedDate);

                if (elements.isRecurringCheckbox) {
                    elements.isRecurringCheckbox.checked = false;
                    toggleRecurringOptions();
                    state.selectedDate = clickedDate;
                    updateSelectedDateInfo();
                }
            };
        });
    }
};

const updateCalendar = () => {
    const i18n = Utils.getI18n();
    
    const monthYearString = state.currentDate.toLocaleDateString(i18n.locale, {
        month: "long",
        year: "numeric",
    });
    if (elements.monthYearElement) {
        elements.monthYearElement.textContent = monthYearString;
    }

    state.schedules = Utils.buildCalendarSchedules(state.currentDate, state.allSchedules);

    const datesHTML = TimetableUI.renderMonthCalendar(
        state.currentDate,
        state.schedules,
        state.selectedDate
    );
    
    if (elements.datesElement) {
        elements.datesElement.innerHTML = datesHTML;
    }

    attachCalendarHandlers();
};

const attachCalendarHandlers = () => {
    const dateElements = elements.datesElement?.querySelectorAll(".date:not(.inactive)");
    dateElements?.forEach((dateEl) => {
        dateEl.addEventListener("click", () => {
            const dateKey = dateEl.getAttribute("data-date");
            const [year, month, day] = dateKey.split("-");
            const clickedDate = new Date(year, month - 1, day);
            displayScheduleDetail(clickedDate);

            dateElements.forEach((el) => el.classList.remove("selected"));
            dateEl.classList.add("selected");
        });
    });

    const selectedKey = Utils.getDateKey(state.selectedDate);
    const selectedEl = Array.from(dateElements || []).find((el) => 
        el.getAttribute("data-date") === selectedKey
    );
    if (selectedEl) {
        selectedEl.classList.add("selected");
    }
};

const displayScheduleDetail = (date) => {
    state.selectedDate = date;
    window.CURRENT_DATE_KEY = Utils.getDateKey(date);
    const i18n = Utils.getI18n();

    const options = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    };
    
    if (elements.selectedDateElement) {
        elements.selectedDateElement.textContent = date.toLocaleDateString(i18n.locale, options);
    }
    
    updateSelectedDateInfo();

    const scheduleHTML = TimetableUI.renderScheduleDetail(
        date,
        state.schedules,
        state.isAssistant,
        state.myDeptId
    );
    
    if (elements.scheduleListElement) {
        elements.scheduleListElement.innerHTML = scheduleHTML;
    }
};

/* ========== DATA LOADING ========== */

const refreshSchedules = async () => {
    if (state.isLoadingSchedules) return;

    state.isLoadingSchedules = true;
    
    if (elements.datesElement) {
        elements.datesElement.innerHTML = TimetableUI.showLoading();
    }
    if (elements.scheduleListElement) {
        elements.scheduleListElement.innerHTML = TimetableUI.showStatusMessage("Loading schedule...");
    }

    try {
        const filters = {
            classId: elements.classFilterSelect?.value || "",
            courseCode: elements.courseFilterSelect?.value || "",
            lecturerId: elements.lecturerFilterSelect?.value || ""
        };

        state.allSchedules = await TimetableAPI.fetchSchedules(
            state.currentDate,
            filters,
            state.cachedClasses
        );
        
        if (state.currentView === 'week') {
            renderWeekView();
        } else {
            updateCalendar();
            displayScheduleDetail(state.selectedDate);
        }
        
    } catch (error) {
        console.error("Unable to load schedules", error);
        if (elements.scheduleListElement) {
            elements.scheduleListElement.innerHTML = TimetableUI.showStatusMessage(
                "Unable to load schedules.", 
                "fa-solid fa-triangle-exclamation"
            );
        }
    } finally {
        state.isLoadingSchedules = false;
    }
};

const loadClassOptions = async () => {
    try {
        state.cachedClasses = await TimetableAPI.fetchClasses();

        if (elements.courseFilterSelect) {
            elements.courseFilterSelect.innerHTML = TimetableUI.renderCourseFilterOptions(state.cachedClasses);
        }

        if (elements.classSelect) {
            elements.classSelect.innerHTML = TimetableUI.renderClassOptions(state.cachedClasses);
        }

        if (elements.classFilterSelect) {
            elements.classFilterSelect.innerHTML = TimetableUI.renderClassFilterOptions(state.cachedClasses);
        }

    } catch (error) {
        console.error("Failed to load classes", error);
        if (elements.classSelect) {
            elements.classSelect.innerHTML = '<option value="">Error loading classes</option>';
        }
    }
};

const loadLecturerOptions = async () => {
    try {
        state.cachedLecturers = await TimetableAPI.fetchLecturers();
        
        if (elements.lecturerSelect) {
            elements.lecturerSelect.innerHTML = '<option value="">-- Select a class first --</option>';
            elements.lecturerSelect.disabled = true;
        }

        if (elements.lecturerFilterSelect) {
            elements.lecturerFilterSelect.innerHTML = TimetableUI.renderLecturerFilterOptions(state.cachedLecturers);
            elements.lecturerFilterSelect.onchange = () => refreshSchedules();
        }

    } catch (error) {
        console.error('Error loading lecturers:', error);
        if (elements.lecturerSelect) {
            elements.lecturerSelect.innerHTML = '<option value="">-- Error loading options --</option>';
        }
    }
};

const loadClassLecturers = async (classId) => {
    try {
        const lecturers = await TimetableAPI.loadClassLecturers(classId);
        
        if (lecturers.length === 0) {
            if (elements.lecturerSelect) {
                elements.lecturerSelect.innerHTML = '<option value="">-- No lecturers found --</option>';
            }
            return;
        }
        
        const primaryLecturer = lecturers.find(lec => lec.is_primary);
        
        if (elements.lecturerSelect) {
            elements.lecturerSelect.innerHTML = TimetableUI.renderLecturerOptions(lecturers);
            
            if (primaryLecturer) {
                elements.lecturerSelect.value = primaryLecturer.user_id;
            }
        }
        
    } catch (error) {
        console.error('Error loading class lecturers:', error);
        if (elements.lecturerSelect) {
            elements.lecturerSelect.innerHTML = '<option value="">-- Error loading lecturers --</option>';
        }
    }
};

/* ========== MODAL MANAGEMENT ========== */

const openModal = (isEdit = false, schedule = null, occurrenceDate = null) => {
    if (!elements.modal) return;
    
    elements.modal.classList.add("show");

    if (isEdit && schedule) {
        if (elements.modalTitle) {
            elements.modalTitle.textContent = occurrenceDate ? "Edit Single Occurrence" : "Edit Schedule";
        }
        if (elements.saveBtn) {
            elements.saveBtn.textContent = "Update";
        }
        state.editingScheduleId = schedule.schedule_id;
        state.editingOccurrenceDate = occurrenceDate;

        populateFormForEdit(schedule, occurrenceDate);
    } else {
        if (elements.modalTitle) {
            elements.modalTitle.textContent = "Add new schedule";
        }
        if (elements.saveBtn) {
            elements.saveBtn.textContent = "Save";
        }
        state.editingScheduleId = null;
        state.editingOccurrenceDate = null;
        resetForm();
    }
};

const closeModal = () => {
    if (elements.modal) {
        elements.modal.classList.remove("show");
    }
    state.editingScheduleId = null;
    state.editingOccurrenceDate = null;

    if (elements.isRecurringCheckbox) {
        elements.isRecurringCheckbox.disabled = false;
    }
};

const openActionModal = (action, schedule, dateKey) => {
    if (!elements.actionModal) return;
    const i18n = Utils.getI18n();

    state.pendingAction = action;
    state.pendingSchedule = schedule;
    state.pendingDateKey = dateKey;

    const date = new Date(dateKey);
    const dateStr = date.toLocaleDateString(i18n.locale, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    });

    if (elements.actionThisDay) {
        elements.actionThisDay.style.display = 'flex';
        elements.actionThisDay.className = 'btn-primary';
    }
    if (elements.actionAllDays) {
        elements.actionAllDays.style.width = 'auto';
    }

    if (action === 'edit') {
        if (elements.actionModalTitle) elements.actionModalTitle.textContent = i18n.actionModal_title_edit || 'Edit Schedule';
        if (elements.actionModalMessage) {
            const msg = (i18n.actionModal_msg_edit || `Do you want to edit only {date}, or all occurrences of this recurring schedule?`).replace('{date}', dateStr);
            elements.actionModalMessage.textContent = msg;
        }
        if (elements.actionThisDay) {
            elements.actionThisDay.innerHTML = '<i class="fa-solid fa-calendar-day"></i> ' + (i18n.btn_edit_this_day || 'Edit this day');
        }
        if (elements.actionAllDays) {
            elements.actionAllDays.innerHTML = '<i class="fa-solid fa-calendar-week"></i> ' + (i18n.btn_edit_all || 'Edit all');
        }
    } else if (action === 'delete') {
        if (elements.actionModalTitle) elements.actionModalTitle.textContent = i18n.actionModal_title_delete || 'Delete Schedule';
        if (elements.actionModalMessage) {
            const msg = (i18n.actionModal_msg_delete || `Do you want to delete only {date}, or all occurrences of this recurring schedule?`).replace('{date}', dateStr);
            elements.actionModalMessage.textContent = msg;
        }
        if (elements.actionThisDay) {
            elements.actionThisDay.className = 'btn-delete';
            elements.actionThisDay.innerHTML = '<i class="fa-solid fa-calendar-day"></i> ' + (i18n.btn_delete_this_day || 'Delete this day');
        }
        if (elements.actionAllDays) {
            elements.actionAllDays.innerHTML = '<i class="fa-solid fa-calendar-week"></i> ' + (i18n.btn_delete_all || 'Delete all');
        }
    } else if (action === 'cancel') {
        if (elements.actionModalTitle) elements.actionModalTitle.textContent = i18n.actionModal_title_cancel || 'Cancel Schedule';
        if (elements.actionModalMessage) {
            const msg = (i18n.actionModal_msg_cancel || `Do you want to cancel only {date}, or all occurrences?`).replace('{date}', dateStr);
            elements.actionModalMessage.textContent = msg;
        }
        if (elements.actionThisDay) {
            elements.actionThisDay.style.background = '#FF9800';
            elements.actionThisDay.innerHTML = '<i class="fa-solid fa-calendar-day"></i> ' + (i18n.btn_cancel_this_day || 'Cancel this day');
        }
        if (elements.actionAllDays) {
            elements.actionAllDays.innerHTML = '<i class="fa-solid fa-calendar-week"></i> ' + (i18n.btn_cancel_all || 'Cancel all');
        }
    } else if (action === 'restore') {
        if (elements.actionModalTitle) elements.actionModalTitle.textContent = i18n.actionModal_title_restore || 'Restore Schedule';
        const isRecurring = state.pendingDateKey !== undefined && state.pendingDateKey !== null;
        if (elements.actionModalMessage) {
            if (isRecurring) {
                const dateStr = state.pendingDateKey ? new Date(state.pendingDateKey.replace(/-/g, '/')).toLocaleDateString(i18n.locale, { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
                const msg = (i18n.actionModal_msg_restore || `Do you want to restore only {date}, or all occurrences?`).replace('{date}', dateStr);
                elements.actionModalMessage.textContent = msg;
                if (elements.actionThisDay) {
                    elements.actionThisDay.style.display = 'block';
                    elements.actionThisDay.innerHTML = '<i class="fa-solid fa-calendar-day"></i> ' + (i18n.btn_restore_this_day || 'Restore this day');
                }
                if (elements.actionAllDays) {
                    elements.actionAllDays.style.width = 'auto';
                    elements.actionAllDays.innerHTML = '<i class="fa-solid fa-calendar-week"></i> ' + (i18n.btn_restore_all || 'Restore all');
                }
            } else {
                elements.actionModalMessage.textContent = i18n.actionModal_msg_restore_global || `This schedule is globally inactive. Restoring will re-activate the entire schedule.`;
                if (elements.actionThisDay) {
                    elements.actionThisDay.style.display = 'none';
                }
                if (elements.actionAllDays) {
                    elements.actionAllDays.style.width = '100%';
                    elements.actionAllDays.innerHTML = '<i class="fa-solid fa-rotate-left"></i> ' + (i18n.btn_restore_all_occurrences || 'Restore All Occurrences');
                }
            }
        } else {
            if (elements.actionThisDay) {
                elements.actionThisDay.style.display = 'none';
            }
            if (elements.actionAllDays) {
                elements.actionAllDays.style.width = '100%';
                elements.actionAllDays.className = 'btn-restore';
                elements.actionAllDays.innerHTML = '<i class="fa-solid fa-rotate-left"></i> ' + (i18n.btn_restore_all_occurrences || 'Restore All Occurrences');
            }
        }
    }

    elements.actionModal.classList.add("show");
};

const closeActionModal = () => {
    if (elements.actionModal) {
        elements.actionModal.classList.remove("show");
    }
    state.pendingAction = null;
    state.pendingSchedule = null;
    state.pendingDateKey = null;
};

/* ========== FORM MANAGEMENT ========== */

const resetForm = () => {
    if (elements.scheduleForm) {
        elements.scheduleForm.reset();
    }
    if (elements.scheduleTypeInput) {
        elements.scheduleTypeInput.value = "lecture";
    }
    if (elements.dayOfWeekSelect) {
        elements.dayOfWeekSelect.value = Utils.getDayOfWeekValue(state.selectedDate);
    }
    if (elements.effectiveFromInput) {
        elements.effectiveFromInput.value = Utils.getDateKey(state.selectedDate);
    }
    if (elements.effectiveToInput) {
        elements.effectiveToInput.value = Utils.getDateKey(state.selectedDate);
    }
    if (elements.notesInput) {
        elements.notesInput.value = "";
    }
    if (elements.isRecurringCheckbox) {
        elements.isRecurringCheckbox.checked = false;
    }
    if (elements.isOnlineCheckbox) {
        elements.isOnlineCheckbox.checked = false;
    }
    if (elements.onlineMeetingUrlInput) {
        elements.onlineMeetingUrlInput.disabled = true;
    }
    
    updateSelectedDateInfo();
    toggleRecurringOptions();
    toggleOnlineUrlState();
};

const populateFormForEdit = async (schedule, occurrenceDate = null) => {
    if (elements.classSelect) {
        // Check if the class status is completed or cancelled
        const selectedClass = state.cachedClasses.find(c => c.class_id === schedule.class_id);
        if (selectedClass && (selectedClass.class_status === 'completed' || selectedClass.class_status === 'cancelled')) {
            // Show warning that class is completed/cancelled
            if (window.showToast) {
                window.showToast('warning', `Note: This class is ${selectedClass.class_status}. You cannot add new schedules to this class.`);
            }
        }
        elements.classSelect.value = schedule.class_id;
    }
    
    await loadClassLecturers(schedule.class_id);
    
    if (elements.roomInput) elements.roomInput.value = schedule.room || "";
    if (elements.buildingInput) elements.buildingInput.value = schedule.building || "";
    if (elements.campusInput) elements.campusInput.value = schedule.campus || "";
    if (elements.scheduleTypeInput) elements.scheduleTypeInput.value = schedule.schedule_type || "lecture";
    if (elements.startTimeInput) elements.startTimeInput.value = schedule.start_time?.substring(0, 5) || "";
    if (elements.endTimeInput) elements.endTimeInput.value = schedule.end_time?.substring(0, 5) || "";
    if (elements.notesInput) elements.notesInput.value = schedule.notes || "";
    if (elements.isOnlineCheckbox) elements.isOnlineCheckbox.checked = Boolean(schedule.is_online);
    if (elements.onlineMeetingUrlInput) elements.onlineMeetingUrlInput.value = schedule.online_meeting_url || "";
    
    toggleOnlineUrlState();

    if (elements.lecturerSelect) {
        if (schedule.is_substitute && schedule.lecturer_id) {
            elements.lecturerSelect.value = schedule.lecturer_id;
        } else {
            elements.lecturerSelect.value = "";
        }
    }
    
    handleScheduleTypeChange();

    if (occurrenceDate) {
        if (elements.isRecurringCheckbox) {
            elements.isRecurringCheckbox.checked = false;
            elements.isRecurringCheckbox.disabled = true;
        }

        if (elements.effectiveFromInput) elements.effectiveFromInput.value = occurrenceDate;
        if (elements.effectiveToInput) elements.effectiveToInput.value = occurrenceDate;

        const [y, m, d] = occurrenceDate.split("-");
        state.selectedDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        updateSelectedDateInfo();
    } else {
        if (elements.isRecurringCheckbox) {
            elements.isRecurringCheckbox.disabled = false;
        }

        const isSingleDay = Boolean(
            schedule.effective_from && schedule.effective_to && 
            schedule.effective_from === schedule.effective_to
        );
        
        if (elements.isRecurringCheckbox) {
            elements.isRecurringCheckbox.checked = !isSingleDay;
        }

        if (elements.effectiveFromInput) elements.effectiveFromInput.value = schedule.effective_from || "";
        if (elements.effectiveToInput) {
            elements.effectiveToInput.value = schedule.effective_to || schedule.effective_from || "";
        }

        if (isSingleDay) {
            const [y, m, d] = schedule.effective_from.split("-");
            state.selectedDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
            updateSelectedDateInfo();
        }
    }

    if (elements.dayOfWeekSelect) {
        elements.dayOfWeekSelect.value = schedule.day_of_week;
    }
    
    toggleRecurringOptions();
};

const buildPayloadFromForm = () => {
    const isRecurring = elements.isRecurringCheckbox?.checked || false;
    
    let finalLecturerId = elements.lecturerSelect?.value || null;

    if (finalLecturerId === "" || elements.lecturerSelect?.disabled) {
        finalLecturerId = null;
    }

    const payload = {
        class_id: elements.classSelect?.value,
        lecturer_id: finalLecturerId,
        room: elements.roomInput?.value,
        building: elements.buildingInput?.value,
        campus: elements.campusInput?.value,
        schedule_type: elements.scheduleTypeInput?.value,
        start_time: elements.startTimeInput?.value,
        end_time: elements.endTimeInput?.value,
        is_online: elements.isOnlineCheckbox?.checked || false,
        online_meeting_url: elements.onlineMeetingUrlInput?.value,
        notes: elements.notesInput?.value,
        is_single_day: !isRecurring,
    };

    if (isRecurring) {
        payload.day_of_week = elements.dayOfWeekSelect?.value;
        payload.effective_from = elements.effectiveFromInput?.value;
        payload.effective_to = elements.effectiveToInput?.value || null;
    } else {
        payload.single_date = elements.effectiveFromInput?.value;
    }

    return payload;
};

const updateSelectedDateInfo = () => {
    if (!elements.selectedDateText) return;

    const i18n = Utils.getI18n();
    const options = {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
    };
    
    elements.selectedDateText.textContent = state.selectedDate.toLocaleDateString(i18n.locale, options);
};

const toggleRecurringOptions = () => {
    const isRecurring = elements.isRecurringCheckbox?.checked || false;
    
    if (isRecurring) {
        if (elements.recurringOptions) elements.recurringOptions.style.display = "block";
        if (elements.singleDateInfo) elements.singleDateInfo.style.display = "none";
        if (elements.effectiveFromInput) elements.effectiveFromInput.required = true;
        if (elements.effectiveToInput) elements.effectiveToInput.required = true;
        if (elements.dayOfWeekSelect) elements.dayOfWeekSelect.disabled = false;
    } else {
        if (elements.recurringOptions) elements.recurringOptions.style.display = "none";
        if (elements.singleDateInfo) elements.singleDateInfo.style.display = "flex";
        if (elements.effectiveFromInput) elements.effectiveFromInput.required = false;
        if (elements.effectiveToInput) elements.effectiveToInput.required = false;
        if (elements.dayOfWeekSelect) {
            elements.dayOfWeekSelect.value = Utils.getDayOfWeekValue(state.selectedDate);
            elements.dayOfWeekSelect.disabled = true;
        }
        updateSelectedDateInfo();
    }
};

const toggleOnlineUrlState = () => {
    const isOnline = elements.isOnlineCheckbox?.checked || false;

    if (elements.onlineUrlGroup) {
        elements.onlineUrlGroup.style.display = isOnline ? "block" : "none";
    }
    if (elements.onlineMeetingUrlInput) {
        elements.onlineMeetingUrlInput.disabled = !isOnline;
    }

    if (!isOnline && elements.onlineMeetingUrlInput) {
        elements.onlineMeetingUrlInput.value = "";
    }
};

const handleScheduleTypeChange = () => {
    if (elements.lecturerSelect) {
        elements.lecturerSelect.disabled = false;
        elements.lecturerSelect.style.backgroundColor = "#fff";
    }
};

const handleClassChange = async () => {
    const selectedClassId = elements.classSelect?.value;
    
    if (!selectedClassId) {
        if (elements.lecturerSelect) {
            elements.lecturerSelect.innerHTML = '<option value="">-- Select a class first --</option>';
            elements.lecturerSelect.disabled = true;
        }
        return;
    }
    
    await loadClassLecturers(selectedClassId);
    
    if (elements.lecturerSelect) {
        elements.lecturerSelect.disabled = false;
    }
};

/* ========== CRUD HANDLERS ========== */

const handleEditSchedule = (scheduleId) => {
    const schedule = Utils.getScheduleById(scheduleId, state.allSchedules);
    if (!schedule) return;
    openModal(true, schedule);
};

const handleEditRecurring = (scheduleId, dateKey) => {
    const schedule = Utils.getScheduleById(scheduleId, state.allSchedules);
    if (!schedule) return;
    openActionModal('edit', schedule, dateKey);
};

const handleDeleteSchedule = async (scheduleId) => {
    const i18n = Utils.getI18n();
    const deleteMsg = i18n.deleteConfirmMessage || 'Are you sure you want to delete this schedule?';
    
    const onDelete = async () => {
        try {
            await TimetableAPI.deleteSchedule(scheduleId);
            await refreshSchedules();
            if (window.showToast) {
                window.showToast('success', i18n.timetable_msg_delete_success || 'Schedule deleted successfully!');
            }
        } catch (error) {
            if (window.showToast) {
                window.showToast('error', error.message || i18n.timetable_msg_delete_error || 'Unable to delete schedule.');
            } else {
                alert(error.message || "Unable to delete schedule.");
            }
        }
    };
    
    if (window.ConfirmModal) {
        window.ConfirmModal.show(deleteMsg, onDelete, 'Delete');
    } else {
        if (!confirm(deleteMsg)) return;
        await onDelete();
    }
};

const handleDeleteRecurring = (scheduleId, dateKey) => {
    const schedule = Utils.getScheduleById(scheduleId, state.allSchedules);
    if (!schedule) return;
    openActionModal('delete', schedule, dateKey);
};

const handleToggleSchedule = async (scheduleId) => {
    const schedule = Utils.getScheduleById(scheduleId, state.allSchedules);
    if (!schedule) return;
    
    const isCurrentlyActive = schedule.is_active;
    const action = isCurrentlyActive ? 'cancel' : 'restore';
    openActionModal(action, schedule, null);
};

const handleCancelRecurring = async (scheduleId, dateKey) => {
    const schedule = Utils.getScheduleById(scheduleId, state.allSchedules);
    if (!schedule) return;

    const cancelledDates = schedule.cancelled_dates || [];
    const isCancelledToday = cancelledDates.includes(dateKey);

    if (isCancelledToday || !schedule.is_active) {
        // If already cancelled or inactive, show restore action modal
        openActionModal('restore', schedule, dateKey);
        return;
    }

    // If active, show cancel action modal
    openActionModal('cancel', schedule, dateKey);
};

const handleFormSubmit = async (e) => {
    e.preventDefault();
    
    if (elements.saveBtn) {
        elements.saveBtn.disabled = true;
        elements.saveBtn.textContent = "Saving...";
    }

    try {
        const payload = buildPayloadFromForm();

        if (state.editingScheduleId && state.editingOccurrenceDate) {
            await TimetableAPI.editSingleOccurrence(
                state.editingScheduleId,
                state.editingOccurrenceDate,
                payload
            );
        } else if (state.editingScheduleId) {
            await TimetableAPI.updateSchedule(state.editingScheduleId, payload);
        } else {
            await TimetableAPI.createSchedule(payload);
        }

        closeModal();
        await refreshSchedules();
        if (window.showToast) {
            window.showToast('success', 'Saved successfully!');
        }

    } catch (error) {
        console.error(error);
        if (window.showToast) {
            window.showToast('error', error.message || 'Failed to save.');
        } else {
            alert(error.message || "Failed to save.");
        }
    } finally {
        if (elements.saveBtn) {
            elements.saveBtn.disabled = false;
            elements.saveBtn.textContent = state.editingScheduleId ? "Update" : "Save";
        }
    }
};

/* ========== NAVIGATION ========== */

const navigateCalendar = async (delta) => {
    if (state.currentView === 'month') {
        state.currentDate.setMonth(state.currentDate.getMonth() + delta);
        state.currentDate.setDate(1);
    } else {
        state.currentDate.setDate(state.currentDate.getDate() + (delta * 7));
    }
    state.selectedDate = new Date(state.currentDate);
    await refreshSchedules();
};

const goToToday = async () => {
    state.currentDate = new Date();
    state.selectedDate = new Date();
    
    await refreshSchedules();
    
    const todayKey = Utils.getDateKey(new Date());
    const dates = document.querySelectorAll(".date");
    dates.forEach(d => d.classList.remove("selected"));
    const todayEl = document.querySelector(`.date[data-date="${todayKey}"]`);
    if (todayEl) todayEl.classList.add("selected");
};

const goToDate = async (targetDate) => {
    state.currentDate = new Date(targetDate);
    state.selectedDate = new Date(targetDate);
    
    if (state.currentView === 'month') {
        state.pickerCurrentYear = state.currentDate.getFullYear();
        updatePickerUI();
    }
    
    await refreshSchedules();

    if (state.currentView === 'month') {
        const dateKey = Utils.getDateKey(targetDate);
        const dateEl = document.querySelector(`.date[data-date="${dateKey}"]`);
        
        document.querySelectorAll('.date').forEach(el => el.classList.remove('selected'));
        
        if (dateEl) {
            dateEl.classList.add('selected');
            dateEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        displayScheduleDetail(targetDate);
    }
};

/* ========== MONTH PICKER ========== */

const updatePickerUI = () => {
    if (elements.pickerYearDisplay) {
        elements.pickerYearDisplay.textContent = state.pickerCurrentYear;
    }
    
    const viewingMonth = state.currentDate.getMonth();
    
    elements.monthItems?.forEach(item => {
        item.classList.remove("selected");
        if (parseInt(item.dataset.month) === viewingMonth && 
            state.pickerCurrentYear === state.currentDate.getFullYear()) {
            item.classList.add("selected");
        }
    });
};

const closePicker = () => {
    if (elements.monthPicker) {
        elements.monthPicker.classList.remove("active");
        elements.monthPicker.style.display = "none";
    }
};

/* ========== EVENT LISTENERS ========== */

const setupEventListeners = () => {
    // Navigation
    elements.prevBtn?.addEventListener("click", () => navigateCalendar(-1));
    elements.nextBtn?.addEventListener("click", () => navigateCalendar(1));
    elements.todayBtn?.addEventListener("click", goToToday);
    elements.refreshScheduleBtn?.addEventListener("click", refreshSchedules);
    
    // View switcher
    elements.viewMonthBtn?.addEventListener("click", () => switchView('month'));
    elements.viewWeekBtn?.addEventListener("click", () => switchView('week'));
    
    // Add schedule
    elements.addScheduleBtn?.addEventListener("click", () => openModal(false));
    
    // Modal
    elements.closeModalBtn?.addEventListener("click", closeModal);
    elements.cancelBtn?.addEventListener("click", closeModal);
    elements.modal?.addEventListener("click", (e) => {
        if (e.target === elements.modal) closeModal();
    });
    
    // Action modal
    elements.closeActionModal?.addEventListener("click", closeActionModal);
    elements.actionModal?.addEventListener("click", (e) => {
        if (e.target === elements.actionModal) closeActionModal();
    });
    
    // Action modal buttons
    elements.actionThisDay?.addEventListener("click", async () => {
        const i18n = Utils.getI18n();
        const action = state.pendingAction;
        const schedule = state.pendingSchedule;
        const dateKey = state.pendingDateKey;

        if (action === 'edit') {
            closeActionModal();
            openModal(true, schedule, dateKey);
        } else if (action === 'delete') {
            const deleteMsg = i18n.deleteConfirmMessage || `Are you sure you want to delete the schedule for ${dateKey} only?`;
            
            const onDelete = async () => {
                closeActionModal();
                try {
                    await TimetableAPI.deleteSingleOccurrence(schedule.schedule_id, dateKey);
                    await refreshSchedules();
                    if (window.showToast) {
                        window.showToast('success', i18n.timetable_msg_delete_success || 'Schedule deleted!');
                    }
                } catch (error) {
                    if (window.showToast) {
                        window.showToast('error', error.message || i18n.timetable_msg_delete_error || 'Unable to delete single occurrence.');
                    } else {
                        alert(error.message || "Unable to delete single occurrence.");
                    }
                }
            };
            
            if (window.ConfirmModal) {
                window.ConfirmModal.show(deleteMsg, onDelete, 'Delete');
            } else {
                if (!confirm(deleteMsg)) return;
                await onDelete();
            }
        } else if (action === 'cancel') {
            const cancelMsg = i18n.deleteCancelConfirmMessage || 'Are you sure you want to cancel this schedule occurrence?';
            
            const onCancel = async () => {
                closeActionModal();
                try {
                    await TimetableAPI.toggleSchedule(schedule.schedule_id, false, dateKey);
                    await refreshSchedules();
                    if (window.showToast) {
                        window.showToast('success', i18n.timetable_msg_cancel_success || 'Schedule cancelled!');
                    }
                } catch (error) {
                    if (window.showToast) {
                        window.showToast('error', error.message || i18n.timetable_msg_update_error || 'Unable to update schedule occurrence.');
                    } else {
                        alert(error.message || "Unable to update schedule occurrence.");
                    }
                }
            };
            
            if (window.ConfirmModal) {
                window.ConfirmModal.show(cancelMsg, onCancel, 'Confirm Cancel');
            } else {
                if (!confirm(cancelMsg)) return;
                await onCancel();
            }
        } else if (action === 'restore') {
            const restoreMsg = i18n.deleteRestoreConfirmMessage || 'Are you sure you want to restore this schedule occurrence?';
            
            const onRestore = async () => {
                closeActionModal();
                try {
                    await TimetableAPI.toggleSchedule(schedule.schedule_id, true, dateKey);
                    await refreshSchedules();
                    if (window.showToast) {
                        window.showToast('success', i18n.timetable_msg_restore_success || 'Schedule restored!');
                    }
                } catch (error) {
                    if (window.showToast) {
                        window.showToast('error', error.message || i18n.timetable_msg_update_error || 'Unable to restore schedule occurrence.');
                    } else {
                        alert(error.message || "Unable to restore schedule occurrence.");
                    }
                }
            };
            
            if (window.ConfirmModal) {
                window.ConfirmModal.show(restoreMsg, onRestore, 'Restore');
            } else {
                if (!confirm(restoreMsg)) return;
                await onRestore();
            }
        }
    });
    
    elements.actionAllDays?.addEventListener("click", async () => {
        const i18n = Utils.getI18n();
        const action = state.pendingAction;
        const schedule = state.pendingSchedule;

        if (action === 'edit') {
            closeActionModal();
            openModal(true, schedule);
        } else if (action === 'delete') {
            const deleteMsg = i18n.deleteConfirmMessage || 'Are you sure you want to delete all occurrences?';
            
            const onDelete = async () => {
                closeActionModal();
                try {
                    await TimetableAPI.deleteSchedule(schedule.schedule_id);
                    await refreshSchedules();
                    if (window.showToast) {
                        window.showToast('success', i18n.timetable_msg_delete_success || 'Schedule deleted successfully!');
                    }
                } catch (error) {
                    if (window.showToast) {
                        window.showToast('error', error.message || i18n.timetable_msg_delete_error || 'Unable to delete schedule.');
                    } else {
                        alert(error.message || "Unable to delete schedule.");
                    }
                }
            };
            
            if (window.ConfirmModal) {
                window.ConfirmModal.show(deleteMsg, onDelete, 'Delete');
            } else {
                if (!confirm(deleteMsg)) return;
                await onDelete();
            }
        } else if (action === 'cancel') {
            const cancelMsg = i18n.deleteCancelConfirmMessage || 'Are you sure you want to cancel all occurrences?';
            
            const onCancel = async () => {
                closeActionModal();
                try {
                    await TimetableAPI.toggleSchedule(schedule.schedule_id, false);
                    await refreshSchedules();
                    if (window.showToast) {
                        window.showToast('success', i18n.timetable_msg_cancel_success || 'Schedule cancelled successfully!');
                    }
                } catch (error) {
                    if (window.showToast) {
                        window.showToast('error', error.message || i18n.timetable_msg_update_error || 'Unable to update schedule.');
                    } else {
                        alert(error.message || "Unable to update schedule.");
                    }
                }
            };
            
            if (window.ConfirmModal) {
                window.ConfirmModal.show(cancelMsg, onCancel, 'Confirm Cancel');
            } else {
                if (!confirm(cancelMsg)) return;
                await onCancel();
            }
        } else if (action === 'restore') {
            const restoreMsg = i18n.deleteRestoreConfirmMessage || 'Are you sure you want to restore all occurrences?';
            
            const onRestore = async () => {
                closeActionModal();
                try {
                    await TimetableAPI.toggleSchedule(schedule.schedule_id, true);
                    await refreshSchedules();
                    if (window.showToast) {
                        window.showToast('success', i18n.timetable_msg_restore_success || 'Schedule restored successfully!');
                    }
                } catch (error) {
                    if (window.showToast) {
                        window.showToast('error', error.message || i18n.timetable_msg_update_error || 'Unable to update schedule.');
                    } else {
                        alert(error.message || "Unable to update schedule.");
                    }
                }
            };
            
            if (window.ConfirmModal) {
                window.ConfirmModal.show(restoreMsg, onRestore, 'Restore');
            } else {
                if (!confirm(restoreMsg)) return;
                await onRestore();
            }
        }
    });
    
    // Form
    elements.scheduleForm?.addEventListener("submit", handleFormSubmit);
    elements.scheduleTypeInput?.addEventListener("change", handleScheduleTypeChange);
    elements.classSelect?.addEventListener("change", handleClassChange);
    elements.isRecurringCheckbox?.addEventListener("change", toggleRecurringOptions);
    elements.isOnlineCheckbox?.addEventListener("change", toggleOnlineUrlState);
    
    // Filters
    elements.courseFilterSelect?.addEventListener("change", () => {
        const courseCode = elements.courseFilterSelect.value;
        if (elements.classFilterSelect) {
            elements.classFilterSelect.innerHTML = TimetableUI.renderClassFilterOptions(
                state.cachedClasses,
                courseCode
            );
        }
        refreshSchedules();
    });
    
    elements.classFilterSelect?.addEventListener("change", refreshSchedules);
    
    // Month picker
    elements.monthYearElement?.addEventListener("click", () => {
        const isHidden = elements.monthPicker.style.display === "none" || 
                        !elements.monthPicker.classList.contains("active");
        
        if (isHidden) {
            elements.monthPicker.classList.add("active");
            elements.monthPicker.style.display = "flex";
            state.pickerCurrentYear = state.currentDate.getFullYear();
            updatePickerUI();
        } else {
            closePicker();
        }
    });
    
    elements.pickerPrevYear?.addEventListener("click", () => {
        state.pickerCurrentYear--;
        updatePickerUI();
    });
    
    elements.pickerNextYear?.addEventListener("click", () => {
        state.pickerCurrentYear++;
        updatePickerUI();
    });
    
    elements.monthItems?.forEach(item => {
        item.addEventListener("click", async () => {
            const selectedMonth = parseInt(item.dataset.month);
            state.currentDate = new Date(state.pickerCurrentYear, selectedMonth, 1);
            state.selectedDate = new Date(state.pickerCurrentYear, selectedMonth, 1);
            closePicker();
            await refreshSchedules();
        });
    });
    
    // Close picker on outside click
    document.addEventListener("click", (e) => {
        if (!elements.monthPicker || !elements.monthPicker.classList.contains("active")) return;
        const isClickInsidePicker = elements.monthPicker.contains(e.target);
        const isClickOnToggle = elements.monthYearElement?.contains(e.target);
        if (!isClickInsidePicker && !isClickOnToggle) {
            closePicker();
        }
    });
};

/* ========== URL NAVIGATION ========== */

const checkUrlAndNavigate = async () => {
    const urlParams = new URLSearchParams(window.location.search);
    const targetDateStr = urlParams.get('targetDate');

    if (targetDateStr) {
        console.log("Navigating to requested date:", targetDateStr);
        const [y, m, d] = targetDateStr.split('-');
        const targetDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
        await goToDate(targetDate);
    }
};

/* ========== PUBLIC API ========== */

const PublicAPI = {
    handleEditSchedule,
    handleEditRecurring,
    handleDeleteSchedule,
    handleDeleteRecurring,
    handleToggleSchedule,
    handleCancelRecurring,
    refreshSchedules,
    goToDate
};

// Expose handlers to window for inline onclick handlers
window.handleEditSchedule = handleEditSchedule;
window.handleEditRecurring = handleEditRecurring;
window.handleDeleteSchedule = handleDeleteSchedule;
window.handleDeleteRecurring = handleDeleteRecurring;
window.handleToggleSchedule = handleToggleSchedule;
window.handleCancelRecurring = handleCancelRecurring;

/* ========== INITIALIZATION ========== */

const init = async () => {
    setupEventListeners();
    await loadClassOptions();
    await loadLecturerOptions();
    await switchView(state.currentView);
    await refreshSchedules();
    
    if (!state.isAssistant) {
        await checkUrlAndNavigate();
    }
};

// Initialize on DOM ready
document.addEventListener('DOMContentLoaded', () => {
    window.timetableManager = PublicAPI;
    init();
});