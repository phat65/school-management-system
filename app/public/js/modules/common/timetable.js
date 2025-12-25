const monthYearElement = document.getElementById("monthYear");
const datesElement = document.getElementById("dates");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const refreshScheduleBtn = document.getElementById("refreshScheduleBtn");
const addScheduleBtn = document.getElementById("addScheduleBtn");
const todayBtn = document.getElementById("todayBtn");
const monthPicker = document.getElementById("monthPicker");
const pickerYearDisplay = document.getElementById("pickerYearDisplay");
const pickerPrevYear = document.getElementById("pickerPrevYear");
const pickerNextYear = document.getElementById("pickerNextYear");
const monthItems = document.querySelectorAll(".month-item");
const viewMonthBtn = document.getElementById("viewMonthBtn");
const viewWeekBtn = document.getElementById("viewWeekBtn");
const monthViewContainer = document.getElementById("monthViewContainer");
const weekViewContainer = document.getElementById("weekViewContainer");
const weekHeader = document.getElementById("weekHeader");
const weekGrid = document.getElementById("weekGrid");
const mainContainer = document.querySelector('.main-container');

const selectedDateElement = document.getElementById("selectedDate");
const scheduleListElement = document.getElementById("scheduleList");

const modal = document.getElementById("scheduleModal");
const modalTitle = document.getElementById("modalTitle");
const scheduleForm = document.getElementById("scheduleForm");
const closeModalBtn = document.getElementById("closeModal");
const cancelBtn = document.getElementById("cancelBtn");
const saveBtn = document.getElementById("saveBtn");

const actionModal = document.getElementById("actionModal");
const actionModalTitle = document.getElementById("actionModalTitle");
const actionModalMessage = document.getElementById("actionModalMessage");
const actionThisDay = document.getElementById("actionThisDay");
const actionAllDays = document.getElementById("actionAllDays");
const closeActionModal = document.getElementById("closeActionModal");

const classSelect = document.getElementById("classSelect");
const lecturerSelect = document.getElementById("lecturerSelect");
const roomInput = document.getElementById("scheduleRoom");
const buildingInput = document.getElementById("scheduleBuilding");
const campusInput = document.getElementById("scheduleCampus");
const scheduleTypeInput = document.getElementById("scheduleType");
const startTimeInput = document.getElementById("scheduleStartTime");
const endTimeInput = document.getElementById("scheduleEndTime");
const isRecurringCheckbox = document.getElementById("isRecurring");
const recurringOptions = document.getElementById("recurringOptions");
const singleDateInfo = document.getElementById("singleDateInfo");
const selectedDateText = document.getElementById("selectedDateText");
const effectiveFromInput = document.getElementById("effectiveFrom");
const effectiveToInput = document.getElementById("effectiveTo");
const dayOfWeekSelect = document.getElementById("dayOfWeek");
const isOnlineCheckbox = document.getElementById("isOnline");
const onlineMeetingUrlInput = document.getElementById("onlineMeetingUrl");
const onlineUrlGroup = document.getElementById("onlineUrlGroup");
const notesInput = document.getElementById("scheduleNotes");
const classFilterSelect = document.getElementById("classFilterSelect");
const courseFilterSelect = document.getElementById("courseFilterSelect");

const API_ENDPOINT = "/api/schedules";

const USER_ROLE = window.USER_ROLE || 'student';
const IS_ASSISTANT = USER_ROLE === 'assistant';

// --- I18N SETUP ---
// Lấy dữ liệu từ điển đã khai báo ở file .ejs, nếu không có thì dùng fallback tiếng Anh
const i18n = window.i18nData || {
    locale: 'en-US',
    allCourses: 'All Courses',
    allClasses: 'All Classes',
    allLecturers: 'All Lecturers',
    daysShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
    monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
    noSchedule: 'No schedule for this day',
    today: 'Today'
};

let cachedClasses = [];
let currentDate = new Date();
let selectedDate = new Date();
let schedules = {};
let allSchedules = [];
let isLoadingSchedules = false;
let editingScheduleId = null;
let editingOccurrenceDate = null;
let pendingAction = null;
let pendingSchedule = null;
let pendingDateKey = null;
let cachedLecturers = [];
let pickerCurrentYear = new Date().getFullYear();
let currentView = 'week';


const switchView = async (view) => {
    currentView = view;
    
    const mainContainer = document.querySelector('.main-container');
    // Toolbar controls to toggle class
    const controlsContainer = document.querySelector('.timetable-controls'); 

    if (view === 'month') {
        // --- Month Mode ---
        viewMonthBtn.classList.add("active");
        viewWeekBtn.classList.remove("active");
        
        monthViewContainer.style.display = "block";
        weekViewContainer.style.display = "none";
        
        // Shrink Main Container & Calendar
        if (mainContainer) mainContainer.classList.remove('full-week-mode');
        // Shrink Toolbar (to 1010px)
        if (controlsContainer) controlsContainer.classList.remove('full-width');

        // Reset text (SỬA: Dùng Locale chuẩn)
        const monthYearString = currentDate.toLocaleDateString(i18n.locale, { month: "long", year: "numeric" });
        monthYearElement.textContent = monthYearString;
        
        // Show detail panel again
        if(document.querySelector('.schedule-detail')) {
             document.querySelector('.schedule-detail').style.display = ''; 
        }

        await refreshSchedules();
    } else {
        // --- Week mode ---
        viewWeekBtn.classList.add("active");
        viewMonthBtn.classList.remove("active");
        
        monthViewContainer.style.display = "none";
        weekViewContainer.style.display = "flex";
        
        // Expand Main Container & Calendar
        if (mainContainer) mainContainer.classList.add('full-week-mode');

        // Expand Toolbar (to 100%)
        if (controlsContainer) controlsContainer.classList.add('full-width');
        
        await refreshSchedules();
    }
};

const renderWeekView = () => {

    const dayOfWeek = currentDate.getDay(); 
    const diff = currentDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1);
    const startOfWeek = new Date(currentDate);
    startOfWeek.setDate(diff);

    // Update Header Text (SỬA: Dùng Locale chuẩn)
    const endOfWeek = new Date(startOfWeek);
    endOfWeek.setDate(startOfWeek.getDate() + 6);
    monthYearElement.textContent = `${startOfWeek.toLocaleDateString(i18n.locale, {month:'short', day:'numeric'})} - ${endOfWeek.toLocaleDateString(i18n.locale, {month:'short', day:'numeric'})}, ${endOfWeek.getFullYear()}`;

    // Update Header Row
    let headerHTML = `<div class="week-day-cell empty-corner" style="border-bottom: 1px solid #e0e0e0; background: #f8f9fa;"></div>`;
    const weekDates = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(startOfWeek);
        d.setDate(startOfWeek.getDate() + i);
        weekDates.push(d);
        const isToday = d.toDateString() === new Date().toDateString();
        

        const dayName = i18n.daysShort[d.getDay()];

        headerHTML += `<div class="week-day-cell ${isToday ? 'today' : ''}" style="display: flex; flex-direction: column; justify-content: center; align-items: center; line-height: 1.2; gap: 4px;">
            <span style="font-size: 0.85em; opacity: 0.8; text-transform: uppercase;">${dayName}</span>
            <span style="font-size: 1.2em; font-weight: bold;">${d.getDate()}</span>
        </div>`;
        // --------------------
    }
    weekHeader.innerHTML = headerHTML;

    // Render Grid Empty
    let gridHTML = '';
    for(let i=0; i<7; i++) gridHTML += `<div class="week-col"></div>`;
    weekGrid.innerHTML = gridHTML;
    const cols = weekGrid.querySelectorAll('.week-col');

    // --- DATA FILTERING ---
    const schedulesByDayCol = Array(7).fill(null).map(() => []);

    allSchedules.forEach(sch => {
        weekDates.forEach((date, colIndex) => {
            const dateKey = getDateKey(date);
            const dayOfW = getDayOfWeekValue(date);
            
            // Basic filtering logic
            if ((sch.deleted_dates || []).includes(dateKey)) return;

            let isMatch = false;
            if (sch.effective_from && sch.effective_to && sch.effective_from === sch.effective_to) {
                if (sch.effective_from === dateKey) isMatch = true;
            } else {
                if (sch.day_of_week === dayOfW && dateKey >= sch.effective_from && (!sch.effective_to || dateKey <= sch.effective_to)) {
                    isMatch = true;
                }
            }
            
            const isException = (sch.cancelled_dates || []).includes(dateKey);
            const isActive = sch.is_active ? !isException : isException;

            if (isMatch && isActive) {
                // Add to render list
                schedulesByDayCol[colIndex].push({
                    ...sch,
                    startMinutes: parseTimeToMinutes(sch.start_time),
                    endMinutes: parseTimeToMinutes(sch.end_time)
                });
            }
        });
    });

    schedulesByDayCol.forEach((daySchedules, colIndex) => {
        // [IMPORTANT] Fix Duplicate Data
        // If 2 schedules are identical (Time + Room + Course) -> Keep only one
        const uniqueSchedules = [];
        const seen = new Set();
        
        daySchedules.forEach(item => {
            // Create unique key to identify duplicates
            const uniqueKey = `${item.start_time}-${item.end_time}-${item.room}-${item.course_name}`;
            if (!seen.has(uniqueKey)) {
                seen.add(uniqueKey);
                uniqueSchedules.push(item);
            }
        });

        uniqueSchedules.forEach(sch => {
            
            // Helper: Who is NULL?
            const getRealLecturerId = (scheduleItem) => {
                // If specific ID exists -> Use it
                if (scheduleItem.lecturer_id) return String(scheduleItem.lecturer_id);
                
                // If NULL -> Find homeroom lecturer in cachedClasses
                const classInfo = cachedClasses.find(c => c.class_id === scheduleItem.class_id);
                // Return homeroom ID, or 'unknown' if not found
                return classInfo ? String(classInfo.lecturer_id) : 'unknown-' + scheduleItem.class_id;
            };

            const myLecturerId = getRealLecturerId(sch);

            // CHECK CONFLICT
            const isConflict = uniqueSchedules.some(other => {
                if (String(other.schedule_id) === String(sch.schedule_id)) return false;

                const isTimeOverlap = (sch.startMinutes < other.endMinutes && other.startMinutes < sch.endMinutes);
                if (!isTimeOverlap) return false;

                // Check Role
                const isManagerCheck = (window.USER_ROLE === 'assistant' || window.IS_HEAD_LECTURER);

                if (isManagerCheck) {
                    // Check Room
                    const roomA = (sch.room || "").trim().toLowerCase();
                    const roomB = (other.room || "").trim().toLowerCase();              
                    const buildingA = (sch.building || "").trim().toLowerCase();
                    const buildingB = (other.building || "").trim().toLowerCase();

                    // Conflict when: Room & Building match
                    const isRoomConflict = (
                        roomA !== "" && 
                        roomB !== "" && 
                        roomA === roomB && 
                        buildingA === buildingB
                    );

                    const otherLecturerId = getRealLecturerId(other);
                    
                    // Compare real IDs (converted from Null if needed)
                    const isLecturerConflict = (myLecturerId !== 'unknown' && otherLecturerId !== 'unknown' && myLecturerId === otherLecturerId);

                    return isRoomConflict || isLecturerConflict;

                } else {
                    return true;
                }
            });

            // CALCULATE POSITION (start from 00:00 -> Index 0)
            const START_HOUR = 5; 
            const top = (sch.startMinutes - (START_HOUR * 60)); 
            const height = sch.endMinutes - sch.startMinutes;

            if (top >= 0) {
                const div = document.createElement('div');
                div.className = `event-block ${isConflict ? 'conflict' : ''}`;
                div.style.top = `${top}px`;
                div.style.height = `${height}px`;

                const typeDisplay = sch.schedule_type 
                    ? sch.schedule_type.charAt(0).toUpperCase() + sch.schedule_type.slice(1) 
                    : '';
                
                const timeStr = `${sch.start_time.substring(0, 5)} - ${sch.end_time.substring(0, 5)}`;
                const locationStr = sch.building ? `${sch.room} - ${sch.building}` : sch.room;
                let instructorName = sch.instructor_name || "TBA";
                
                div.innerHTML = `
                    <strong>${sch.class_code || ''} - ${sch.course_name}</strong>
                    <span style="font-weight: 700; font-size: 0.65rem; text-transform: uppercase; color: var(--primary-color); display:block; margin-bottom: 2px;">${typeDisplay}</span>
                    <span><i class="fa-regular fa-clock"></i> ${timeStr}</span>
                    <span><i class="fa-solid fa-location-dot"></i> ${locationStr}</span>
                    <span style="margin-top:auto;"><i class="fa-solid fa-user"></i> ${instructorName}</span>
                `;
                
                div.title = `ID: ${sch.schedule_id}\n${sch.course_name}\n${timeStr}`;

                div.onclick = (e) => { 
                    e.stopPropagation(); 
                    // allow edit depend on department
                    const myDeptId = window.MY_DEPT_ID ? Number(window.MY_DEPT_ID) : null;
                    const scheduleDeptId = sch.department_id ? Number(sch.department_id) : null;
                    
                    // assistants can only edit schedule from their department
                    const isMyDepartment = (myDeptId && scheduleDeptId && myDeptId === scheduleDeptId);
                    if (window.USER_ROLE === 'assistant' && isMyDepartment) {
                        // Check: If recurring schedule (Effective From != Effective To) -> Open Edit Only
                        const isRecurring = sch.effective_from !== sch.effective_to;
                        
                        if (isRecurring) {
                            // Get date of current column
                            const colDateKey = getDateKey(weekDates[colIndex]);
                            // Open modal in Edit Only mode (3rd param is specific date)
                            openModal(true, sch, colDateKey);
                        } else {
                            // Single schedule -> Edit normally
                            handleEditSchedule(sch.schedule_id);
                        }
                    } 
                    else {
                        // Added Lecturer Name and Time to the alert
                        alert(`Class: ${sch.course_name}\nTime: ${timeStr}\nRoom: ${sch.room}\nLecturer: ${instructorName}`);
                    }
                };

                cols[colIndex].appendChild(div);
            }
        });
    });
  if (window.USER_ROLE === 'assistant') {
        cols.forEach((col, index) => {
            col.onclick = (e) => {
                // Identify the clicked date
                const clickedDate = weekDates[index];
                const dateKey = getDateKey(clickedDate);

                // Calculate time based on Y-coordinate
                const rect = col.getBoundingClientRect();
                const clickY = e.clientY - rect.top; // Click position relative to the column top
                const colHeight = rect.height;
                
                const START_HOUR = 5; 
                const MINUTES_IN_DAY = 24 * 60; 
                
                // Calculate minutes
                const clickedMinutes = (clickY / colHeight) * MINUTES_IN_DAY + (START_HOUR * 60);

                // Round to the nearest 30 minutes
                const roundedMinutes = Math.floor(clickedMinutes / 30) * 30;

                // Calculate Start Time
                const startH = Math.floor(roundedMinutes / 60);
                const startM = roundedMinutes % 60;
                
                // Calculate End Time (Default + 60 minutes)
                const endMinutesTotal = roundedMinutes + 60; 
                const endH = Math.floor(endMinutesTotal / 60);
                const endM = endMinutesTotal % 60;

                // Format Time (HH:mm)
                const formatTime = (h, m) => `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
                const startTimeStr = formatTime(startH, startM);
                const endTimeStr = formatTime(endH, endM);

                // Open Modal and Pre-fill Data
                openModal(false); // false = Add Mode

                // Pre-fill Date
                if(effectiveFromInput) effectiveFromInput.value = dateKey;
                if(effectiveToInput) effectiveToInput.value = dateKey;
                
                // Pre-fill Time
                if(startTimeInput) startTimeInput.value = startTimeStr;
                if(endTimeInput) endTimeInput.value = endTimeStr;

                // Pre-fill Day of Week
                if(dayOfWeekSelect) dayOfWeekSelect.value = getDayOfWeekValue(clickedDate);

                // Switch to Single Day mode automatically
                if(isRecurringCheckbox) {
                    isRecurringCheckbox.checked = false;
                    toggleRecurringOptions();
                    selectedDate = clickedDate;
                    updateSelectedDateInfo();
                }
            };
        });
    }
};

// Convert time "07:30" to minutes (450)
const parseTimeToMinutes = (timeStr) => {
  if (!timeStr) return 0;
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
};

const showStatusMessage = (message, icon = "fa-regular fa-calendar") => {
  scheduleListElement.innerHTML = `
    <div class="no-schedule">
      <i class="${icon}"></i>
      <p>${message}</p>
    </div>
  `;
};

const showCalendarLoading = () => {
  datesElement.innerHTML = `
    <div class="no-schedule">
      <i class="fa-solid fa-spinner fa-spin"></i>
      <p>Loading calendar...</p>
    </div>
  `;
};

const getDateKey = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const getSchedulesForDate = (date) => {
  const key = getDateKey(date);
  return schedules[key] || [];
};

const getDayOfWeekValue = (date) => {
  const day = date.getDay();
  return day === 0 ? 7 : day;
};

const requestJson = async (url, options = {}) => {
  const response = await fetch(url, options);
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

const fetchSchedulesFromApi = async () => {
  const selectedClassId = classFilterSelect ? classFilterSelect.value : "";
  const selectedCourseCode = courseFilterSelect ? courseFilterSelect.value : "";
  const lecturerFilter = document.getElementById("lecturerFilterSelect");
  const selectedLecturerId = lecturerFilter ? lecturerFilter.value : "";
  const canViewAll = (window.USER_ROLE === 'assistant' || window.IS_HEAD_LECTURER);

  const params = new URLSearchParams({
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
    includeInactive: "true",
    ...(canViewAll && { departmentId: 'all' }),
    ...(selectedClassId && { classId: selectedClassId }),
    ...(selectedCourseCode && { courseCode: selectedCourseCode }),
    ...(selectedLecturerId && { lecturerId: selectedLecturerId }),
  });

  const payload = await requestJson(`${API_ENDPOINT}?${params.toString()}`);
  let data = payload.data || [];

  // --- FILTER LOGIC: "RETURN OWN DATA" ---
  // Standard Lecturer (Not Head, Not Assistant)
  if (window.USER_ROLE === 'lecturer' && !window.IS_HEAD_LECTURER && window.CURRENT_USER_ID) {
      
      const myId = String(window.CURRENT_USER_ID); 

      data = data.filter(sch => {
          let realTeacherId = null;

          // PRIORITY: Check for substitute teacher
          if (sch.lecturer_id) {
              // Specific teacher assigned (Override) -> That person is the teacher
              realTeacherId = String(sch.lecturer_id);
          } 
          // Default: If no substitute -> Get homeroom teacher
          else {
              // Find class info in cache to know homeroom teacher
              const classInfo = cachedClasses.find(c => String(c.class_id) === String(sch.class_id));
              if (classInfo && classInfo.lecturer_id) {
                  realTeacherId = String(classInfo.lecturer_id);
              }
          }
          return (realTeacherId === myId);
      });
  }

  return data;
};

const createScheduleRequest = (payload) =>
  requestJson(API_ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

const updateScheduleRequest = (scheduleId, payload) =>
  requestJson(`${API_ENDPOINT}/${scheduleId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

const deleteScheduleRequest = (scheduleId) =>
  requestJson(`${API_ENDPOINT}/${scheduleId}`, {
    method: "DELETE"
  });

const toggleScheduleRequest = (scheduleId, isActive, cancelledDate = null) => {
  const body = {};

  if (cancelledDate) {
    body.cancelled_date = cancelledDate;
  } else if (isActive !== null && isActive !== undefined) {
    body.is_active = isActive;
  }

  return requestJson(`${API_ENDPOINT}/${scheduleId}/cancel`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
};

const editSingleOccurrenceRequest = (scheduleId, date, payload) =>
  requestJson(`${API_ENDPOINT}/${scheduleId}/occurrence/${date}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

const deleteSingleOccurrenceRequest = (scheduleId, date) =>
  requestJson(`${API_ENDPOINT}/${scheduleId}/occurrence/${date}`, {
    method: "DELETE"
  });

const getScheduleById = (scheduleId) =>
  allSchedules.find((schedule) => schedule.schedule_id === Number(scheduleId));

const buildCalendarSchedules = () => {
  schedules = {};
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
};

if (todayBtn) {
    todayBtn.addEventListener("click", async () => {
        const now = new Date();
        // Update global variables
        currentDate = new Date(); 
        selectedDate = new Date();
        
        // Call refresh function
        await refreshSchedules();
        
        // Visual effect: focus on today
        const todayKey = getDateKey(now);
        const dates = document.querySelectorAll(".date");
        dates.forEach(d => d.classList.remove("selected"));
        const todayEl = document.querySelector(`.date[data-date="${todayKey}"]`);
        if(todayEl) todayEl.classList.add("selected");
    });
}

if (monthYearElement) {
    monthYearElement.addEventListener("click", () => {
        // Toggle visibility
        const isHidden = monthPicker.style.display === "none" || !monthPicker.classList.contains("active");
        
        if (isHidden) {
            // Open up
            monthPicker.classList.add("active");
            monthPicker.style.display = "flex";
            
            // Sync current year to picker
            pickerCurrentYear = currentDate.getFullYear();
            updatePickerUI();
        } else {
            // Close it
            closePicker();
        }
    });
}

const closePicker = () => {
    monthPicker.classList.remove("active");
    monthPicker.style.display = "none";
};

const updatePickerUI = () => {
    pickerYearDisplay.textContent = pickerCurrentYear;
    
    // Highlight currently viewing month
    const viewingMonth = currentDate.getMonth(); 
    // (Note: Logic to highlight month based on year)
    
    monthItems.forEach(item => {
        item.classList.remove("selected");
        // Highlight only if picker year matches calendar year
        if (parseInt(item.dataset.month) === viewingMonth && pickerCurrentYear === currentDate.getFullYear()) {
            item.classList.add("selected");
        }
    });
};

if (pickerPrevYear) {
    pickerPrevYear.addEventListener("click", () => {
        pickerCurrentYear--;
        updatePickerUI();
    });
}
if (pickerNextYear) {
    pickerNextYear.addEventListener("click", () => {
        pickerCurrentYear++;
        updatePickerUI();
    });
}

monthItems.forEach(item => {
    item.addEventListener("click", async () => {
        const selectedMonth = parseInt(item.dataset.month);
        
        // Update currentDate to selected month/year
        // Set day to 1 to avoid date overflow issues
        currentDate = new Date(pickerCurrentYear, selectedMonth, 1);
        selectedDate = new Date(pickerCurrentYear, selectedMonth, 1); // Reset selected date to start of month

        closePicker();
        await refreshSchedules();
    });
});

const updateSelectedDateInfo = () => {
  if (!selectedDateText) return;

  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  };
  // SỬA: Dùng Locale chuẩn
  selectedDateText.textContent = selectedDate.toLocaleDateString(i18n.locale, options);
};

const toggleRecurringOptions = () => {
  const isRecurring = isRecurringCheckbox.checked;
  if (isRecurring) {
    recurringOptions.style.display = "block";
    singleDateInfo.style.display = "none";
    effectiveFromInput.required = true;
    effectiveToInput.required = true;
    dayOfWeekSelect.disabled = false;
  } else {
    recurringOptions.style.display = "none";
    singleDateInfo.style.display = "flex";
    effectiveFromInput.required = false;
    effectiveToInput.required = false;
    dayOfWeekSelect.value = getDayOfWeekValue(selectedDate);
    dayOfWeekSelect.disabled = true;
    updateSelectedDateInfo();
  }
};

const toggleOnlineUrlState = () => {
  const isOnline = isOnlineCheckbox.checked;

  if (onlineUrlGroup) {
    onlineUrlGroup.style.display = isOnline ? "block" : "none";
  }
  onlineMeetingUrlInput.disabled = !isOnline;

  if (!isOnline) {
    onlineMeetingUrlInput.value = "";
  }
};

const resetForm = () => {
  scheduleForm.reset();
  scheduleTypeInput.value = "lecture";

  dayOfWeekSelect.value = getDayOfWeekValue(selectedDate);
  effectiveFromInput.value = getDateKey(selectedDate);
  effectiveToInput.value = getDateKey(selectedDate);
  notesInput.value = "";
  isRecurringCheckbox.checked = false;
  isOnlineCheckbox.checked = false;
  onlineMeetingUrlInput.disabled = true;
  updateSelectedDateInfo();
  toggleRecurringOptions();
  toggleOnlineUrlState();
};

const handleScheduleTypeChange = () => {
    const type = scheduleTypeInput.value;
    // Allow selecting lecturer for all schedule types
    lecturerSelect.disabled = false;
    lecturerSelect.style.backgroundColor = "#fff";
};

const handleClassChange = async () => {
    const selectedClassId = classSelect.value;
    
    if (!selectedClassId) {
        // Reset lecturer dropdown
        lecturerSelect.innerHTML = '<option value="">-- Select a class first --</option>';
        lecturerSelect.disabled = true;
        return;
    }
    
    // Load lecturers from the selected class
    // This function will auto-select primary lecturer
    await loadClassLecturers(selectedClassId);
    
    // Enable lecturer select (primary is already selected by loadClassLecturers)
    lecturerSelect.disabled = false;
};

const populateFormForEdit = async (schedule, occurrenceDate = null) => {
  classSelect.value = schedule.class_id;
  
  // Load lecturers for this class
  await loadClassLecturers(schedule.class_id);
  
  roomInput.value = schedule.room || "";
  buildingInput.value = schedule.building || "";
  campusInput.value = schedule.campus || "";
  scheduleTypeInput.value = schedule.schedule_type || "lecture";
  startTimeInput.value = schedule.start_time?.substring(0, 5) || "";
  endTimeInput.value = schedule.end_time?.substring(0, 5) || "";
  notesInput.value = schedule.notes || "";
  isOnlineCheckbox.checked = Boolean(schedule.is_online);
  onlineMeetingUrlInput.value = schedule.online_meeting_url || "";
  toggleOnlineUrlState();

  if (schedule.is_substitute && schedule.lecturer_id) {
      lecturerSelect.value = schedule.lecturer_id;
  } else {
      lecturerSelect.value = ""; 
  }
  handleScheduleTypeChange();

  if (occurrenceDate) {
    isRecurringCheckbox.checked = false;
    isRecurringCheckbox.disabled = true;

    effectiveFromInput.value = occurrenceDate;
    effectiveToInput.value = occurrenceDate;

    const [y, m, d] = occurrenceDate.split("-");
    selectedDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
    updateSelectedDateInfo();
  } else {
    isRecurringCheckbox.disabled = false;

    const isSingleDay = Boolean(
      schedule.effective_from && schedule.effective_to && schedule.effective_from === schedule.effective_to
    );
    isRecurringCheckbox.checked = !isSingleDay;

    effectiveFromInput.value = schedule.effective_from || "";
    effectiveToInput.value = schedule.effective_to || schedule.effective_from || "";

    if (isSingleDay) {
      const [y, m, d] = schedule.effective_from.split("-");
      selectedDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
      updateSelectedDateInfo();
    }
  }

  dayOfWeekSelect.value = schedule.day_of_week;
  toggleRecurringOptions();
};

const openModal = (isEdit = false, schedule = null, occurrenceDate = null) => {
  modal.classList.add("show");

  if (isEdit && schedule) {
    modalTitle.textContent = occurrenceDate ? "Edit Single Occurrence" : "Edit Schedule";
    saveBtn.textContent = "Update";
    editingScheduleId = schedule.schedule_id;
    editingOccurrenceDate = occurrenceDate;

    populateFormForEdit(schedule, occurrenceDate);
  } else {
    modalTitle.textContent = "Add new schedule";
    saveBtn.textContent = "Save";
    editingScheduleId = null;
    editingOccurrenceDate = null;
    resetForm();
  }
};

const closeModal = () => {
  modal.classList.remove("show");
  editingScheduleId = null;
  editingOccurrenceDate = null;

  if (isRecurringCheckbox) isRecurringCheckbox.disabled = false;
};

const openActionModal = (action, schedule, dateKey) => {
  if (!actionModal) return;

  pendingAction = action;
  pendingSchedule = schedule;
  pendingDateKey = dateKey;

  const date = new Date(dateKey);
  const dateStr = date.toLocaleDateString(i18n.locale, { // SỬA: Dùng locale
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  actionThisDay.style.display = 'flex';
  actionThisDay.className = 'btn-primary';
  actionAllDays.style.width = 'auto';

  if (action === 'edit') {
    actionModalTitle.textContent = 'Edit Schedule';
    actionModalMessage.textContent = `Do you want to edit only ${dateStr}, or all occurrences of this recurring schedule?`;
    actionThisDay.innerHTML = '<i class="fa-solid fa-calendar-day"></i> Edit this day';
    actionAllDays.innerHTML = '<i class="fa-solid fa-calendar-week"></i> Edit all';

  } else if (action === 'delete') {
    actionModalTitle.textContent = 'Delete Schedule';
    actionModalMessage.textContent = `Do you want to delete only ${dateStr}, or all occurrences of this recurring schedule?`;
    actionThisDay.className = 'btn-delete';
    actionThisDay.innerHTML = '<i class="fa-solid fa-calendar-day"></i> Delete this day';
    actionAllDays.innerHTML = '<i class="fa-solid fa-calendar-week"></i> Delete all';

  } else if (action === 'cancel') {
    actionModalTitle.textContent = 'Cancel Schedule';
    actionModalMessage.textContent = `Do you want to CANCEL only ${dateStr}, or all occurrences?`;
    actionThisDay.style.background = '#FF9800';
    actionThisDay.innerHTML = '<i class="fa-solid fa-calendar-day"></i> Cancel this day';
    actionAllDays.innerHTML = '<i class="fa-solid fa-calendar-week"></i> Cancel all';
  } else if (action === 'restore') {
    actionModalTitle.textContent = 'Restore Schedule';
    actionModalMessage.textContent = `This schedule is globally inactive. Restoring will re-activate ALL occurrences.`;

    actionThisDay.style.display = 'none';

    actionAllDays.style.width = '100%';
    actionAllDays.className = 'btn-restore';
    actionAllDays.innerHTML = '<i class="fa-solid fa-rotate-left"></i> Restore All Occurrences';
  }

  actionModal.classList.add("show");
};

const closeActionModalFn = () => {
  if (!actionModal) return;
  actionModal.classList.remove("show");
  pendingAction = null;
  pendingSchedule = null;
  pendingDateKey = null;
};

const renderClassOptions = (filterByCourseCode = null) => {
    if (classSelect) {
        const currentValue = classSelect.value;
        
        let optionsHTML = '<option value="">-- Select a class --</option>';
        cachedClasses.forEach(cls => {
             const courseName = cls.course ? cls.course.course_name : '';
             
             optionsHTML += `<option value="${cls.class_id}" data-default-lecturer="${cls.lecturer_id}">
                ${cls.class_code} - ${courseName} - ${cls.class_name}
            </option>`;
        });
        classSelect.innerHTML = optionsHTML;
        
        // Restore value
        if (currentValue) classSelect.value = currentValue;
    }

    if (classFilterSelect) {
        // SỬA: Dùng i18n cho option đầu tiên
        let filterHTML = `<option value="">${i18n.allClasses}</option>`;
        
        const filteredList = filterByCourseCode 
            ? cachedClasses.filter(cls => cls.course && cls.course.course_code === filterByCourseCode)
            : cachedClasses;

        filteredList.forEach(cls => {
            const courseName = cls.course ? cls.course.course_name : '';
            const code = cls.class_code || '';
            const name = cls.class_name || '';
            
            filterHTML += `<option value="${cls.class_id}">
                ${code} - ${courseName} - ${name}
            </option>`;
        });
        classFilterSelect.innerHTML = filterHTML;
    }
};

const fetchClassOptions = async () => {
  if (cachedClasses.length > 0) return;

  try {
    const payload = await requestJson('/api/schedules/options/classes');
    cachedClasses = payload.data || [];

    if (courseFilterSelect) {
        const courseMap = new Map();
        const uniqueCourses = [];

        cachedClasses.forEach(cls => {
            if (cls.course && cls.course.course_code && !courseMap.has(cls.course.course_code)) {
                courseMap.set(cls.course.course_code, true);
                uniqueCourses.push({
                    code: cls.course.course_code,
                    name: cls.course.course_name
                });
            }
        });
        
        uniqueCourses.sort((a, b) => a.code.localeCompare(b.code));

        // SỬA: Dùng i18n cho option đầu tiên
        let courseHTML = `<option value="">${i18n.allCourses}</option>`;
        uniqueCourses.forEach(c => {
            courseHTML += `<option value="${c.code}">${c.code} - ${c.name}</option>`;
        });
        courseFilterSelect.innerHTML = courseHTML;
    }

    renderClassOptions(); 

  } catch (error) {
    console.error("Failed to load classes", error);
    if (classSelect) classSelect.innerHTML = '<option value="">Error loading classes</option>';
  }
};

const fetchLecturerOptions = async () => {
    try {
        // Only load lecturers for the filter dropdown, not the modal
        const payload = await requestJson('/api/schedules/options/lecturers');
        cachedLecturers = payload.data || [];
        
        // DON'T populate modal dropdown here - it will be populated per class
        // Initialize modal dropdown with placeholder
        if(lecturerSelect) {
            lecturerSelect.innerHTML = '<option value="">-- Select a class first --</option>';
            lecturerSelect.disabled = true;
        }

        // Only populate filter dropdown
        const filterSelect = document.getElementById("lecturerFilterSelect");
        if (filterSelect) {
             // SỬA: Dùng i18n cho option đầu tiên
             let filterHtml = `<option value="">${i18n.allLecturers}</option>`;
             cachedLecturers.forEach(lec => {
                const name = lec.user ? lec.user.full_name : lec.lecturer_code;
                filterHtml += `<option value="${lec.user_id}">${name} (${lec.lecturer_code})</option>`;
             });
             filterSelect.innerHTML = filterHtml;
             filterSelect.onchange = () => refreshSchedules();
        }

    } catch (e) { 
        console.error('Error loading lecturers:', e); 
        if(lecturerSelect) {
            lecturerSelect.innerHTML = '<option value="">-- Error loading options --</option>';
        }
    }
};

const buildPayloadFromForm = () => {
  const isRecurring = isRecurringCheckbox.checked;
  
  let finalLecturerId = lecturerSelect.value;

  // If empty or disabled, keep null (but this should not happen with new default logic)
  if (finalLecturerId === "" || lecturerSelect.disabled) {
      finalLecturerId = null; 
  }

  const payload = {
    class_id: classSelect.value,
    lecturer_id: finalLecturerId,
    room: roomInput.value,
    building: buildingInput.value,
    campus: campusInput.value,
    schedule_type: scheduleTypeInput.value,
    start_time: startTimeInput.value,
    end_time: endTimeInput.value,
    is_online: isOnlineCheckbox.checked,
    online_meeting_url: onlineMeetingUrlInput.value,
    notes: notesInput.value,
    is_single_day: !isRecurring,
  };

  if (isRecurring) {
    payload.day_of_week = dayOfWeekSelect.value;
    payload.effective_from = effectiveFromInput.value;
    payload.effective_to = effectiveToInput.value || null;
  } else {
    payload.single_date = effectiveFromInput.value;
  }

  return payload;
};

const displayScheduleDetail = (date) => {
  selectedDate = date;
  window.CURRENT_DATE_KEY = getDateKey(date);

  const options = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric"
  };
  // SỬA: Dùng Locale chuẩn
  selectedDateElement.textContent = date.toLocaleDateString(i18n.locale, options);
  updateSelectedDateInfo();

  const daySchedules = getSchedulesForDate(date);

  if (daySchedules.length === 0) {
    // SỬA: Dùng text từ i18n
    showStatusMessage(i18n.noSchedule);
    return;
  }

  const currentDateKey = getDateKey(date);
  let schedulesHTML = "";

  daySchedules.forEach((schedule) => {
    const cancelledDates = schedule.cancelled_dates || [];
    const isException = cancelledDates.includes(currentDateKey);
    const isEffectiveActive = schedule.is_active ? !isException : isException;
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
    } else if (!schedule.is_active && isException) {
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

    const isRecurring = !(schedule.effective_from && schedule.effective_to && schedule.effective_from === schedule.effective_to);
    const recurringBadge = isRecurring ?
      '<span class="recurring-badge"><i class="fa-solid fa-repeat"></i> Recurring</span>' :
      "";

    let actionButtons = '';

    if (IS_ASSISTANT) {
      const myDeptId = window.MY_DEPT_ID;
      const scheduleDeptId = schedule.department_id;
      const canEdit = myDeptId && scheduleDeptId && (Number(myDeptId) === Number(scheduleDeptId));
      if (canEdit) {
        if (isRecurring) {
          actionButtons = `
            <button class="btn-edit" onclick="handleEditRecurring(${schedule.schedule_id}, '${currentDateKey}')">
              <i class="fa-solid fa-pen"></i> Edit
            </button>
            
            <button class="${isEffectiveActive ? 'btn-cancel-schedule' : 'btn-restore'}" 
                    onclick="handleCancelRecurring(${schedule.schedule_id}, '${currentDateKey}')">
              ${isEffectiveActive 
                ? '<i class="fa-solid fa-ban"></i> Cancel' 
                : '<i class="fa-solid fa-rotate-left"></i> Restore'}
            </button>
            
            <button class="btn-delete" onclick="handleDeleteRecurring(${schedule.schedule_id}, '${currentDateKey}')">
              <i class="fa-solid fa-trash"></i> Delete
            </button>
          `;
        } else {
          actionButtons = `
            <button class="btn-edit" onclick="handleEditSchedule(${schedule.schedule_id})">
              <i class="fa-solid fa-pen"></i> Edit
            </button>
            <button class="${schedule.is_active ? 'btn-cancel-schedule' : 'btn-restore'}" 
                    onclick="handleToggleSchedule(${schedule.schedule_id})">
              ${schedule.is_active 
                ? '<i class="fa-solid fa-ban"></i> Cancel' 
                : '<i class="fa-solid fa-rotate-left"></i> Restore'}
            </button>
            <button class="btn-delete" onclick="handleDeleteSchedule(${schedule.schedule_id})">
              <i class="fa-solid fa-trash"></i> Delete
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

  scheduleListElement.innerHTML = schedulesHTML;
};

const updateCalendar = () => {
  const currentYear = currentDate.getFullYear();
  const currentMonth = currentDate.getMonth();
  const firstDay = new Date(currentYear, currentMonth, 0);
  const lastDay = new Date(currentYear, currentMonth + 1, 0);
  const totalDays = lastDay.getDate();
  const firstDayIndex = firstDay.getDay();
  const lastDayIndex = lastDay.getDay();

  // SỬA: Dùng Locale chuẩn
  const monthYearString = currentDate.toLocaleDateString(i18n.locale, {
    month: "long",
    year: "numeric",
  });
  monthYearElement.textContent = monthYearString;

  buildCalendarSchedules();

  let datesHTML = "";

  for (let i = firstDayIndex; i > 0; i -= 1) {
    const prevDate = new Date(currentYear, currentMonth, 0 - i + 1);
    datesHTML += `<div class="date inactive">${prevDate.getDate()}</div>`;
  }

  for (let i = 1; i <= totalDays; i += 1) {
    const date = new Date(currentYear, currentMonth, i);
    const activeClass = date.toDateString() === new Date().toDateString() ? "active" : "";
    const daySchedules = getSchedulesForDate(date);

    let scheduleClass = "";
    if (daySchedules.length > 0) {
      const dateKey = getDateKey(date);

      let hasRealActive = false;
      let hasRealCancelled = false;

      daySchedules.forEach(sch => {
        const exc = (sch.cancelled_dates || []).includes(dateKey);
        const isEffActive = sch.is_active ? !exc : exc;
        if (isEffActive) hasRealActive = true;
        else hasRealCancelled = true;
      });

      if (hasRealActive) {
        scheduleClass = "has-schedule";
      } else if (hasRealCancelled) {
        scheduleClass = "has-cancelled";
      }
    }

    datesHTML += `<div class="date ${activeClass} ${scheduleClass}" data-date="${getDateKey(date)}">${i}</div>`;
  }

  for (let i = 1; i <= 7 - lastDayIndex; i += 1) {
    const nextDate = new Date(currentYear, currentMonth + 1, i);
    datesHTML += `<div class="date inactive">${nextDate.getDate()}</div>`;
  }

  datesElement.innerHTML = datesHTML;

  const dateElements = datesElement.querySelectorAll(".date:not(.inactive)");
  dateElements.forEach((dateEl) => {
    dateEl.addEventListener("click", () => {
      const dateKey = dateEl.getAttribute("data-date");
      const [year, month, day] = dateKey.split("-");
      const clickedDate = new Date(year, month - 1, day);
      displayScheduleDetail(clickedDate);

      dateElements.forEach((el) => el.classList.remove("selected"));
      dateEl.classList.add("selected");
    });
  });

  const selectedKey = getDateKey(selectedDate);
  const selectedEl = Array.from(dateElements).find((el) => el.getAttribute("data-date") === selectedKey);
  if (selectedEl) {
    selectedEl.classList.add("selected");
  }
};

// Replace old refreshSchedules with this one
const refreshSchedules = async () => {
  if (isLoadingSchedules) return;

  isLoadingSchedules = true;
  showCalendarLoading();
  showStatusMessage("Loading schedule...");

  try {
    // Fetch new data from Server (filters applied)
    allSchedules = await fetchSchedulesFromApi();
    
    // [IMPORTANT] Check current View and re-render
    if (currentView === 'week') {
        renderWeekView(); // Re-render week view
    } else {
        updateCalendar(); // Re-render month view
    }
    
    // If month view, show details on right; if week view, do not
    if (currentView === 'month') {
        displayScheduleDetail(selectedDate);
    }
    
  } catch (error) {
    console.error("Unable to load schedules", error);
    showStatusMessage("Unable to load schedules.", "fa-solid fa-triangle-exclamation");
  } finally {
    isLoadingSchedules = false;
  }
};

const navigateCalendar = async (delta) => {
    if (currentView === 'month') {
        currentDate.setMonth(currentDate.getMonth() + delta);
        
        currentDate.setDate(1); // Reset to day 1 to avoid month overflow
    } else {
        // Week View: Jump +/- 7 days
        currentDate.setDate(currentDate.getDate() + (delta * 7));
    }
    selectedDate = new Date(currentDate);
    await refreshSchedules();
};

// Attach new events
if (prevBtn) prevBtn.onclick = () => navigateCalendar(-1);
if (nextBtn) nextBtn.onclick = () => navigateCalendar(1);

// Switch View button event
if(viewMonthBtn) viewMonthBtn.addEventListener("click", () => switchView('month'));
if(viewWeekBtn) viewWeekBtn.addEventListener("click", () => switchView('week'));

prevBtn.addEventListener("click", () => {
  moveMonth(-1);
});

nextBtn.addEventListener("click", () => {
  moveMonth(1);
});

refreshScheduleBtn.addEventListener("click", () => {
  refreshSchedules();
});

if (addScheduleBtn) {
  addScheduleBtn.addEventListener("click", () => {
    openModal(false);
  });
}

if (closeModalBtn) {
  closeModalBtn.addEventListener("click", closeModal);
}

if (cancelBtn) {
  cancelBtn.addEventListener("click", closeModal);
}

if (modal) {
  modal.addEventListener("click", (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });
}
if (scheduleTypeInput) {
    scheduleTypeInput.addEventListener("change", handleScheduleTypeChange);
}
if (classSelect) {
    classSelect.addEventListener("change", handleClassChange);
}

if (isRecurringCheckbox) {
  isRecurringCheckbox.addEventListener("change", toggleRecurringOptions);
}

if (isOnlineCheckbox) {
  isOnlineCheckbox.addEventListener("change", toggleOnlineUrlState);
}

if (closeActionModal) {
  closeActionModal.addEventListener("click", closeActionModalFn);
}

if (actionModal) {
  actionModal.addEventListener("click", (event) => {
    if (event.target === actionModal) {
      closeActionModalFn();
    }
  });
}

if (actionThisDay) {
  actionThisDay.addEventListener("click", async () => {
    const action = pendingAction;
    const schedule = pendingSchedule;
    const dateKey = pendingDateKey;

    closeActionModalFn();

    if (action === 'edit') {
      openModal(true, schedule, dateKey);

    } else if (action === 'delete') {
      if (!confirm(`Are you sure you want to delete the schedule for ${dateKey} only?`)) return;

      try {
        await deleteSingleOccurrenceRequest(schedule.schedule_id, dateKey);
        await refreshSchedules();
      } catch (error) {
        alert(error.message || "Unable to delete single occurrence.");
      }

    } else if (action === 'cancel' || action === 'restore') {
      try {
        await toggleScheduleRequest(schedule.schedule_id, null, dateKey);
        await refreshSchedules();
      } catch (error) {
        alert(error.message || "Unable to update single occurrence.");
      }
    }
  });
}

if (actionAllDays) {
  actionAllDays.addEventListener("click", async () => {
    const action = pendingAction;
    const schedule = pendingSchedule;
    closeActionModalFn();

    if (action === 'edit') {
      openModal(true, schedule);
    } else if (action === 'delete') {
      handleDeleteSchedule(schedule.schedule_id);
    } else if (action === 'cancel') {
      handleToggleSchedule(schedule.schedule_id);
    } else if (action === 'restore') {
      await toggleScheduleRequest(schedule.schedule_id, true);
      await refreshSchedules();
    }
  });
}

window.handleEditSchedule = (scheduleId) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) return;
  openModal(true, schedule);
};

window.handleEditRecurring = (scheduleId, dateKey) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) return;
  openActionModal('edit', schedule, dateKey);
};

window.handleDeleteSchedule = async (scheduleId) => {
  if (!confirm("Are you sure you want to delete this schedule?")) return;
  try {
    await deleteScheduleRequest(scheduleId);
    await refreshSchedules();
  } catch (error) {
    alert(error.message || "Unable to delete schedule.");
  }
};

window.handleDeleteRecurring = (scheduleId, dateKey) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) return;
  openActionModal('delete', schedule, dateKey);
};

window.handleToggleSchedule = async (scheduleId) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) return;
  try {
    await toggleScheduleRequest(scheduleId, !schedule.is_active);
    await refreshSchedules();
  } catch (error) {
    alert(error.message || "Unable to update schedule status.");
  }
};

window.handleCancelRecurring = async (scheduleId, dateKey) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) return;

  const cancelledDates = schedule.cancelled_dates || [];
  const isCancelledToday = cancelledDates.includes(dateKey);

  if (isCancelledToday) {
    try {
      await toggleScheduleRequest(scheduleId, null, dateKey);
      await refreshSchedules();
    } catch (error) {
      alert(error.message || "Unable to restore single occurrence.");
    }
    return;
  }

  if (!schedule.is_active) {
    try {
      await toggleScheduleRequest(scheduleId, null, dateKey);
      await refreshSchedules();
    } catch (error) {
      alert(error.message || "Unable to restore single occurrence.");
    }
    return;
  }

  openActionModal('cancel', schedule, dateKey);
};

if (courseFilterSelect) {
    courseFilterSelect.addEventListener("change", () => {
        const courseCode = courseFilterSelect.value;
        renderClassOptions(courseCode);
        refreshSchedules();
    });
}

// Class selection event -> Refresh Schedule
if (classFilterSelect) {
    classFilterSelect.addEventListener("change", () => {
        refreshSchedules();
    });
}

document.addEventListener("click", (e) => {
    // If picker not open, return
    if (!monthPicker || !monthPicker.classList.contains("active")) return;
    // Check click target
    const isClickInsidePicker = monthPicker.contains(e.target);
    const isClickOnToggle = monthYearElement.contains(e.target);
    // If click OUTSIDE -> Close
    if (!isClickInsidePicker && !isClickOnToggle) {
        closePicker();
    }
});
const showNotification = (message) => {
    // Create toast div
    const toast = document.createElement("div");
    toast.className = "toast-notification";
    toast.innerHTML = `<i class="fa-solid fa-bell"></i> <span>${message}</span>`;
    document.body.appendChild(toast);

    requestAnimationFrame(() => {
        toast.classList.add("show");
    });

    // Auto hide after 5 seconds
    setTimeout(() => {
        toast.classList.remove("show");
        // Remove from DOM after hidden
        setTimeout(() => toast.remove(), 500);
    }, 5000);
};

if (scheduleForm) {
    scheduleForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        
        // Lock save button to prevent multiple clicks
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.textContent = "Saving...";
        }

        try {
            const payload = buildPayloadFromForm();

            // CHECK: Editing single day (Edit Only) or all?
            // (editingOccurrenceDate assigned when calling openModal with date param)
            if (editingScheduleId && editingOccurrenceDate) {
                // Case 1: Edit specific day of recurring series
                await editSingleOccurrenceRequest(editingScheduleId, editingOccurrenceDate, payload);
            } 
            else if (editingScheduleId) {
                // Case 2: Edit all (or single schedule)
                await updateScheduleRequest(editingScheduleId, payload);
            } 
            else {
                // Case 3: Create new
                await createScheduleRequest(payload);
            }

            // Close modal and reload immediately
            closeModal();
            await refreshSchedules();
            showNotification("Saved successfully!");

        } catch (error) {
            console.error(error);
            alert(error.message || "Failed to save.");
        } finally {
            if (saveBtn) {
                saveBtn.disabled = false;
                saveBtn.textContent = editingScheduleId ? "Update" : "Save";
            }
        }
    });
}

const goToDate = async (targetDate) => {
    currentDate = new Date(targetDate);
    selectedDate = new Date(targetDate);
    
    if (currentView === 'month') {
        if(typeof pickerCurrentYear !== 'undefined') pickerCurrentYear = currentDate.getFullYear();
        if(typeof updatePickerUI === 'function') updatePickerUI();
    }
    
    await refreshSchedules();

    if (currentView === 'month') {
        const dateKey = getDateKey(targetDate);
        const dateEl = document.querySelector(`.date[data-date="${dateKey}"]`);
        
        document.querySelectorAll('.date').forEach(el => el.classList.remove('selected'));
        
        if (dateEl) {
            dateEl.classList.add('selected');
            dateEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        displayScheduleDetail(targetDate);
    } 
};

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

(async () => {
  await fetchClassOptions();
  await fetchLecturerOptions();
  await switchView(currentView)
  await refreshSchedules();
  if (!IS_ASSISTANT) {
      await checkUrlAndNavigate();
  }
})();

const loadClassLecturers = async (classId) => {
    try {
        // Get class lecturers from the class management API
        const response = await fetch(`/assistant/api/classes/${classId}/lecturers`);
        const payload = await response.json();
        
        if (!payload.success || !payload.data || !payload.data.lecturers) {
            lecturerSelect.innerHTML = '<option value="">-- No lecturers found --</option>';
            return;
        }
        
        const lecturers = payload.data.lecturers;
        
        // Sort: Primary first, then assistants
        const sortedLecturers = lecturers.sort((a, b) => {
            if (a.is_primary && !b.is_primary) return -1;
            if (!a.is_primary && b.is_primary) return 1;
            return 0;
        });
        
        // Find primary lecturer
        const primaryLecturer = sortedLecturers.find(lec => lec.is_primary);
        
        // Build options - Auto-select primary lecturer by adding 'selected' attribute
        let optionsHTML = '';
        
        sortedLecturers.forEach(lec => {
            const role = lec.is_primary ? 'Primary Lecturer' : 'Lecturer';
            const selected = lec.is_primary ? 'selected' : '';
            optionsHTML += `<option value="${lec.user_id}" ${selected}>${lec.name} (${lec.lecturer_code}) - ${role}</option>`;
        });
        
        lecturerSelect.innerHTML = optionsHTML;
        
        // Force set value to ensure it displays
        if (primaryLecturer) {
            lecturerSelect.value = primaryLecturer.user_id;
        }
        
    } catch (error) {
        console.error('Error loading class lecturers:', error);
        lecturerSelect.innerHTML = '<option value="">-- Error loading lecturers --</option>';
    }
};