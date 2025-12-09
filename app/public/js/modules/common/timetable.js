const monthYearElement = document.getElementById("monthYear");
const datesElement = document.getElementById("dates");
const prevBtn = document.getElementById("prevBtn");
const nextBtn = document.getElementById("nextBtn");
const refreshScheduleBtn = document.getElementById("refreshScheduleBtn");
const addScheduleBtn = document.getElementById("addScheduleBtn");

const selectedDateElement = document.getElementById("selectedDate");
const scheduleListElement = document.getElementById("scheduleList");

const modal = document.getElementById("scheduleModal");
const modalTitle = document.getElementById("modalTitle");
const scheduleForm = document.getElementById("scheduleForm");
const closeModalBtn = document.getElementById("closeModal");
const cancelBtn = document.getElementById("cancelBtn");
const saveBtn = document.getElementById("saveBtn");

// Action modal elements (for assistant only)
const actionModal = document.getElementById("actionModal");
const actionModalTitle = document.getElementById("actionModalTitle");
const actionModalMessage = document.getElementById("actionModalMessage");
const actionThisDay = document.getElementById("actionThisDay");
const actionAllDays = document.getElementById("actionAllDays");
const closeActionModal = document.getElementById("closeActionModal");

const classSelect = document.getElementById("classSelect");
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
const onlineUrlGroup = document.getElementById("onlineUrlGroup"); // Đã thêm lấy element này
const notesInput = document.getElementById("scheduleNotes");

const API_ENDPOINT = "/api/schedules";

// Get user role from window (set in HTML)
const USER_ROLE = window.USER_ROLE || 'student';
const IS_ASSISTANT = USER_ROLE === 'assistant';

let cachedClasses = []; // Lưu cache để không phải gọi API nhiều lần
let currentDate = new Date();
let selectedDate = new Date();
let schedules = {};
let allSchedules = [];
let isLoadingSchedules = false;
let editingScheduleId = null;
let editingOccurrenceDate = null;

// For action modal
let pendingAction = null;
let pendingSchedule = null;
let pendingDateKey = null;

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
  const params = new URLSearchParams({
    month: currentDate.getMonth() + 1,
    year: currentDate.getFullYear(),
    includeInactive: "true",
  });

  const payload = await requestJson(`${API_ENDPOINT}?${params.toString()}`);
  return payload.data || [];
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
  requestJson(`${API_ENDPOINT}/${scheduleId}`, { method: "DELETE" });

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

// NEW: Edit single occurrence
const editSingleOccurrenceRequest = (scheduleId, date, payload) =>
  requestJson(`${API_ENDPOINT}/${scheduleId}/occurrence/${date}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });

// NEW: Delete single occurrence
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
          return false; // TRẢ VỀ FALSE ĐỂ NÓ BIẾN MẤT KHỎI LỊCH
      }
      
      const effectiveFromStr = schedule.effective_from;
      const effectiveToStr = schedule.effective_to;

      if (effectiveFromStr && effectiveToStr && effectiveFromStr === effectiveToStr) {
        // Single day schedule
        return dateStr === effectiveFromStr; 
      }

      // Recurring schedule
      if (schedule.day_of_week !== dayOfWeek) {
        return false;
      }

      if (effectiveFromStr && dateStr < effectiveFromStr) {
        return false;
      }

      if (effectiveToStr && dateStr > effectiveToStr) {
        return false;
      }

      // QUAN TRỌNG: Luôn hiển thị schedule dù active hay không
      // Để logic displayScheduleDetail quyết định việc tô màu
      return true;
    });

    if (daySchedules.length > 0) {
      schedules[dateKey] = daySchedules.map((schedule) => ({ ...schedule }));
    }
  }
};

const updateSelectedDateInfo = () => {
  //Nếu không tìm thấy thẻ này (trang Student/Lecturer) thì thoát luôn
  if (!selectedDateText) return;
  
  const options = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  selectedDateText.textContent = selectedDate.toLocaleDateString("en-US", options);
};

const toggleRecurringOptions = () => {
  const isRecurring = isRecurringCheckbox.checked;
  if (isRecurring) {
    recurringOptions.style.display = "block";
    singleDateInfo.style.display = "none";
    effectiveFromInput.required = true;
    dayOfWeekSelect.disabled = false;
  } else {
    recurringOptions.style.display = "none";
    singleDateInfo.style.display = "flex";
    effectiveFromInput.required = false;
    // Không xóa value effectiveFromInput để tránh lỗi ngày
    dayOfWeekSelect.value = getDayOfWeekValue(selectedDate);
    dayOfWeekSelect.disabled = true;
    updateSelectedDateInfo();
  }
};

const toggleOnlineUrlState = () => {
  const isOnline = isOnlineCheckbox.checked;
  
  // Logic ẩn hiện ô nhập link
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
  isRecurringCheckbox.checked = false; //mặc định k tick
  isOnlineCheckbox.checked = false;
  onlineMeetingUrlInput.disabled = true;
  updateSelectedDateInfo();
  toggleRecurringOptions();
  toggleOnlineUrlState();
};

const populateFormForEdit = (schedule, occurrenceDate = null) => {
  // 1. Điền các thông tin cơ bản 
  classSelect.value = schedule.class_id;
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

  // 2. LOGIC QUAN TRỌNG: Xử lý ngày tháng
  if (occurrenceDate) {
      // --- TRƯỜNG HỢP: SỬA 1 NGÀY LẺ (Occurrence) ---
      // Ép về dạng Single Day
      isRecurringCheckbox.checked = false; 
      isRecurringCheckbox.disabled = true; // Khóa không cho tick lặp lại
      
      // Điền đúng ngày đang chọn vào ô input
      effectiveFromInput.value = occurrenceDate;
      effectiveToInput.value = occurrenceDate;
      
      // Update text hiển thị
      const [y, m, d] = occurrenceDate.split("-");
      selectedDate = new Date(parseInt(y), parseInt(m) - 1, parseInt(d));
      updateSelectedDateInfo();
      
  } else {
      // --- TRƯỜNG HỢP: SỬA LỊCH GỐC ---
      isRecurringCheckbox.disabled = false; // Mở khóa
      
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
  
  // Set thứ trong tuần
  dayOfWeekSelect.value = schedule.day_of_week;
  toggleRecurringOptions();
};

const openModal = (isEdit = false, schedule = null, occurrenceDate = null) => {
  modal.classList.add("show");
  
  if (isEdit && schedule) {
    modalTitle.textContent = occurrenceDate ? "Edit Single Occurrence" : "Edit Schedule";
    saveBtn.textContent = "Update";
    editingScheduleId = schedule.schedule_id;
    editingOccurrenceDate = occurrenceDate; // Lưu ngày đang sửa vào biến toàn cục
    
    populateFormForEdit(schedule, occurrenceDate); // Truyền ngày vào hàm điền form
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
  editingOccurrenceDate = null; // <--- Reset biến này
  
  // Mở lại nút checkbox (đề phòng bị disabled ở bước 3)
  if (isRecurringCheckbox) isRecurringCheckbox.disabled = false;
};

// NEW: Open action choice modal
const openActionModal = (action, schedule, dateKey) => {
  if (!actionModal) return;
  
  pendingAction = action;
  pendingSchedule = schedule;
  pendingDateKey = dateKey;

  const date = new Date(dateKey);
  const dateStr = date.toLocaleDateString("en-US", { 
    weekday: "long", year: "numeric", month: "long", day: "numeric" 
  });

  // Reset button styles and visibility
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
  } 
  else if (action === 'restore') {
    // RESTORE MODAL (Chỉ dùng khi restore từ trạng thái Cancel All)
    actionModalTitle.textContent = 'Restore Schedule';
    actionModalMessage.textContent = `This schedule is globally inactive. Restoring will re-activate ALL occurrences.`;
    
    // Ẩn nút This Day đi vì đang tắt tổng không restore 1 ngày được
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

const fetchClassOptions = async () => {
    if (cachedClasses.length > 0) return; // Nếu có rồi thì thôi

    try {
        const payload = await requestJson('/api/schedules/options/classes');
        cachedClasses = payload.data || [];
        
        // Render options vào thẻ select
        let optionsHTML = '<option value="">-- Select a class --</option>';
        cachedClasses.forEach(cls => {
            // Hiển thị dạng: CSE101.1.2025F - Introduction to Programming...
            optionsHTML += `<option value="${cls.class_id}">${cls.class_code} - ${cls.class_name}</option>`;
        });
        
        if (classSelect) {
            classSelect.innerHTML = optionsHTML;
        }
    } catch (error) {
        console.error("Failed to load classes", error);
        if (classSelect) {
            classSelect.innerHTML = '<option value="">Error loading classes</option>';
        }
    }
};

const buildPayloadFromForm = () => {
  const isRecurring = isRecurringCheckbox.checked;
  const payload = {
    class_id: classSelect.value ? Number(classSelect.value) : null,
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
    // SỬA LỖI LỆCH NGÀY: Lấy trực tiếp từ input
    payload.single_date = effectiveFromInput.value;
  }

  return payload;
};

const displayScheduleDetail = (date) => {
  selectedDate = date;
  window.CURRENT_DATE_KEY = getDateKey(date);
  
  const options = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  selectedDateElement.textContent = date.toLocaleDateString("en-US", options);
  updateSelectedDateInfo();

  const daySchedules = getSchedulesForDate(date);

  if (daySchedules.length === 0) {
    showStatusMessage("No schedule for this day");
    return;
  }

  const currentDateKey = getDateKey(date);
  let schedulesHTML = "";

  daySchedules.forEach((schedule) => {
    // LOGIC HIỂN THỊ THÔNG MINH (ACTIVE / CANCELLED / RESTORED)
    const cancelledDates = schedule.cancelled_dates || [];
    const isException = cancelledDates.includes(currentDateKey);
    
    // isEffectiveActive: Ngày này có "sống" không?
    // Nếu cha sống -> ngày sống (trừ khi là ngoại lệ).
    // Nếu cha chết -> ngày chết (trừ khi là ngoại lệ - được restore).
    const isEffectiveActive = schedule.is_active ? !isException : isException;
    
    // Class CSS cho card (mờ/gạch ngang nếu chết)
    const cardClass = isEffectiveActive ? "" : "cancelled";
    
    // Badge hiển thị trạng thái
    let statusBadge = "";
    if (!isEffectiveActive) {
        if (schedule.is_active) {
             statusBadge = '<span class="cancelled-badge">CANCELLED</span>';
        } else {
             statusBadge = '<span class="cancelled-badge">CANCELLED</span>';
        }
    } else if (!schedule.is_active && isException) {
        // Trường hợp đặc biệt: Được restore trong khi cha đang tắt
        statusBadge = '<span class="type-badge" style="background: #4CAF50;">RESTORED</span>';
    }

    const timeDisplay = `${schedule.start_time.substring(0, 5)} - ${schedule.end_time.substring(0, 5)}`;
    const locationDisplay = schedule.building ? `${schedule.room} - ${schedule.building}` : schedule.room;

    const isOnline = schedule.is_online && schedule.online_meeting_url;
    const locationOrOnlineDisplay = isOnline
      ? `<a href="${schedule.online_meeting_url}" target="_blank" style="color: #2196F3; text-decoration: none;">${schedule.online_meeting_url}</a> <span style="background: #4CAF50; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px; margin-left: 5px;">ONLINE</span>`
      : locationDisplay;

    const typeLabels = {
      lecture: "Lecture",
      lab: "Lab",
      tutorial: "Tutorial",
      exam: "Exam",
      review: "Review",
    };
    const typeBadge = `<span class="type-badge">${typeLabels[schedule.schedule_type] || schedule.schedule_type}</span>`;

    const isRecurring = !(schedule.effective_from && schedule.effective_to && schedule.effective_from === schedule.effective_to);
    const recurringBadge = isRecurring
      ? '<span style="background: #9C27B0; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px; margin-left: 8px;"><i class="fa-solid fa-repeat"></i> Recurring</span>'
      : "";

    // Build action buttons
    let actionButtons = '';
    
    if (IS_ASSISTANT) {
      if (isRecurring) {
        // Nút Cancel/Restore hiển thị dựa trên trạng thái thực tế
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
        // Single day schedule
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

    schedulesHTML += `
        <div class="schedule-card ${cardClass}">
            <h4>${schedule.course_name}${typeBadge}${recurringBadge}${statusBadge}</h4>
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
                    <span>${schedule.instructor_name}</span>
                </div>
                
                ${schedule.notes ? `
                <div class="info-item" style="color: #555; font-style: italic; align-items: flex-start;">
                    <i class="fa-regular fa-note-sticky" style="margin-top: 3px;"></i>
                    <span>${schedule.notes}</span>
                </div>
                ` : ""}

                ${isRecurring ? `
                <div class="info-item" style="color: #9C27B0;">
                    <i class="fa-solid fa-calendar-days"></i>
                    <span>From ${schedule.effective_from} ${schedule.effective_to ? "to " + schedule.effective_to : "(ongoing)"}</span>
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

  const monthYearString = currentDate.toLocaleDateString("default", {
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
      // LOGIC MÀU CHẤM TRÊN LỊCH
      // Chúng ta phải tính lại trạng thái thực tế (isEffectiveActive)
      // Để quyết định chấm đỏ (Active) hay chấm cam (Cancelled)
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
        scheduleClass = "has-schedule"; // Chấm đỏ
      } else if (hasRealCancelled) {
        scheduleClass = "has-cancelled"; // Chấm cam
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

const refreshSchedules = async () => {
  if (isLoadingSchedules) {
    return;
  }

  isLoadingSchedules = true;
  showCalendarLoading();
  showStatusMessage("Loading schedule...");

  try {
    allSchedules = await fetchSchedulesFromApi();
    updateCalendar();
    displayScheduleDetail(selectedDate);
  } catch (error) {
    console.error("Unable to load schedules", error);
    showStatusMessage("Unable to load schedules. Please try again later.", "fa-solid fa-triangle-exclamation");
  } finally {
    isLoadingSchedules = false;
  }
};

const moveMonth = async (delta) => {
  currentDate.setMonth(currentDate.getMonth() + delta);
  selectedDate = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
  await refreshSchedules();
};

// Event listeners
// main.js - Tìm đoạn scheduleForm.addEventListener("submit")

if (scheduleForm) {
  scheduleForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const payload = buildPayloadFromForm();

    try {
      if (editingScheduleId) {
        // --- LOGIC MỚI Ở ĐÂY ---
        if (editingOccurrenceDate) {
            // Case 1: Đang sửa 1 ngày lẻ (Edit Only) -> Gọi API riêng
            await editSingleOccurrenceRequest(editingScheduleId, editingOccurrenceDate, payload);
        } else {
            // Case 2: Đang sửa lịch gốc (Edit All) -> Gọi API cũ
            await updateScheduleRequest(editingScheduleId, payload);
        }
      } else {
        // Case 3: Tạo mới
        await createScheduleRequest(payload);
      }
      
      closeModal();
      await refreshSchedules();
    } catch (error) {
      alert(error.message || "Unable to save schedule.");
    }
  });
}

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

if (isRecurringCheckbox) {
  isRecurringCheckbox.addEventListener("change", toggleRecurringOptions);
}

if (isOnlineCheckbox) {
  isOnlineCheckbox.addEventListener("change", toggleOnlineUrlState);
}

// Action modal listeners (assistant only)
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

// Action Modal Buttons
if (actionThisDay) {
  actionThisDay.addEventListener("click", async () => {
    // 1. Lưu dữ liệu quan trọng trước khi đóng modal
    const action = pendingAction;
    const schedule = pendingSchedule;
    const dateKey = pendingDateKey;

    // 2. Đóng modal chọn hành động
    closeActionModalFn();
    
    // 3. Xử lý logic
    if (action === 'edit') {
      // --- SỬA LOGIC EDIT ---
      // Thay vì gửi request ngay, ta MỞ FORM để người dùng sửa
      // Truyền thêm tham số dateKey để biết là đang sửa ngày nào
      openModal(true, schedule, dateKey); 
      
    } else if (action === 'delete') {
      // --- LOGIC DELETE ---
      if (!confirm(`Are you sure you want to delete the schedule for ${dateKey} only?`)) return;
      
      try {
        // Gọi API xóa 1 ngày
        await deleteSingleOccurrenceRequest(schedule.schedule_id, dateKey);
        await refreshSchedules();
      } catch (error) {
        alert(error.message || "Unable to delete single occurrence.");
      }
      
    } else if (action === 'cancel' || action === 'restore') {
      // Logic Cancel/Restore cũ (giữ nguyên)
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
      // Restore All
      await toggleScheduleRequest(schedule.schedule_id, true);
      await refreshSchedules();
    }
  });
}

// Global functions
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

// LOGIC XỬ LÝ NÚT CANCEL/RESTORE CHO LỊCH LẶP (THÔNG MINH)
window.handleCancelRecurring = async (scheduleId, dateKey) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) return;

  const cancelledDates = schedule.cancelled_dates || [];
  const isCancelledToday = cancelledDates.includes(dateKey);

  // LOGIC HYBRID:
  // 1. Nếu ngày này ĐÃ BỊ HỦY LẺ (Exception) -> RESTORE NGAY (Không cần hỏi)
  //    Bất kể cha đang tắt hay bật, việc xóa exception sẽ đưa ngày này về trạng thái của cha.
  //    Nhưng nếu cha đang tắt, mà ta xóa exception (là restore), thì nó vẫn tắt theo cha?
  //    -> Không, logic backend ta đã thống nhất: Toggle cancelled_date.
  if (isCancelledToday) {
      try {
        await toggleScheduleRequest(scheduleId, null, dateKey);
        await refreshSchedules();
      } catch (error) {
        alert(error.message || "Unable to restore single occurrence.");
      }
      return; 
  }
  
  // 2. Nếu ngày này chưa bị hủy lẻ:
  
  // A. Nếu Cha đang TẮT -> Tức là ngày này cũng đang TẮT.
  //    Người dùng bấm vào đây nghĩa là muốn RESTORE ngày này (làm ngoại lệ để nó Sáng).
  //    RESTORE NGAY (Không cần hỏi).
  if (!schedule.is_active) {
      try {
        await toggleScheduleRequest(scheduleId, null, dateKey);
        await refreshSchedules();
      } catch (error) {
        alert(error.message || "Unable to restore single occurrence.");
      }
      return;
  }

  // B. Nếu Cha đang BẬT -> Tức là ngày này đang Sáng.
  //    Người dùng bấm vào đây nghĩa là muốn CANCEL.
  //    HIỆN POPUP ĐỂ XÁC NHẬN (Tránh bấm nhầm hủy cả dây).
  openActionModal('cancel', schedule, dateKey);
};

// Initialize
(async () => {
  await fetchClassOptions()
  await refreshSchedules();
})();