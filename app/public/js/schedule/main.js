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

const classIdInput = document.getElementById("classId");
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
const onlineUrlGroup = document.getElementById("onlineUrlGroup");
const onlineMeetingUrlInput = document.getElementById("onlineMeetingUrl");
const notesInput = document.getElementById("scheduleNotes");

const API_ENDPOINT = "/api/public/schedules";

let currentDate = new Date();
let selectedDate = new Date();
let schedules = {};
let allSchedules = [];
let isLoadingSchedules = false;
let editingScheduleId = null;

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

const toggleScheduleRequest = (scheduleId, isActive) =>
  requestJson(`${API_ENDPOINT}/${scheduleId}/cancel`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ is_active: isActive }),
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

const updateSelectedDateInfo = () => {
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
    effectiveFromInput.value = "";
    effectiveToInput.value = "";
    dayOfWeekSelect.value = getDayOfWeekValue(selectedDate);
    dayOfWeekSelect.disabled = true;
    updateSelectedDateInfo();
  }
};

const toggleOnlineUrlState = () => {
  const isOnline = isOnlineCheckbox.checked;

  if (onlineUrlGroup) { // Kiểm tra xem element có tồn tại không để tránh lỗi null
      if (isOnline) {
        onlineUrlGroup.style.display = "block"; // Hiện
        onlineMeetingUrlInput.disabled = false;
        onlineMeetingUrlInput.required = true;  // Bắt buộc nhập khi hiện
      } else {
        onlineUrlGroup.style.display = "none";  // Ẩn
        onlineMeetingUrlInput.disabled = true;
        onlineMeetingUrlInput.value = "";       // Xóa trắng
        onlineMeetingUrlInput.required = false; // Bỏ bắt buộc
      }
  } else {
      console.error("Không tìm thấy ID 'onlineUrlGroup' trong HTML");
  }
};

const resetForm = () => {
  scheduleForm.reset();
  scheduleTypeInput.value = "lecture";
  dayOfWeekSelect.value = getDayOfWeekValue(selectedDate);
  effectiveFromInput.value = getDateKey(selectedDate);
  effectiveToInput.value = "";
  notesInput.value = "";
  isRecurringCheckbox.checked = true;
  isOnlineCheckbox.checked = false;
  // onlineMeetingUrlInput.disabled = true;
  updateSelectedDateInfo();
  toggleRecurringOptions();
  toggleOnlineUrlState();
};

const populateFormForEdit = (schedule) => {
  classIdInput.value = schedule.class_id;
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

  const isSingleDay = Boolean(
    schedule.effective_from && schedule.effective_to && schedule.effective_from === schedule.effective_to
  );

  isRecurringCheckbox.checked = !isSingleDay;

  if (isSingleDay) {
    const [year, month, day] = schedule.effective_from.split("-");
    selectedDate = new Date(year, month - 1, day);
    updateSelectedDateInfo();
    dayOfWeekSelect.value = schedule.day_of_week;
  } else {
    effectiveFromInput.value = schedule.effective_from || "";
    effectiveToInput.value = schedule.effective_to || "";
    dayOfWeekSelect.value = schedule.day_of_week;
  }

  toggleRecurringOptions();
};

const openModal = (isEdit = false, schedule = null) => {
  modal.classList.add("show");
  if (isEdit && schedule) {
    modalTitle.textContent = "Edit schedule";
    saveBtn.textContent = "Update";
    editingScheduleId = schedule.schedule_id;
    populateFormForEdit(schedule);
  } else {
    modalTitle.textContent = "Add new schedule";
    saveBtn.textContent = "Save";
    editingScheduleId = null;
    resetForm();
  }
};

const closeModal = () => {
  modal.classList.remove("show");
  editingScheduleId = null;
};

const buildPayloadFromForm = () => {
  const isRecurring = isRecurringCheckbox.checked;
  const payload = {
    class_id: classIdInput.value,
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
    payload.single_date = getDateKey(selectedDate);
  }

  return payload;
};

const displayScheduleDetail = (date) => {
  selectedDate = date;
  const options = { weekday: "long", year: "numeric", month: "long", day: "numeric" };
  selectedDateElement.textContent = date.toLocaleDateString("en-US", options);
  updateSelectedDateInfo();

  const daySchedules = getSchedulesForDate(date);

  if (daySchedules.length === 0) {
    showStatusMessage("No schedule for this day");
    return;
  }

  let schedulesHTML = "";

  /* --- Thay thế nội dung bên trong daySchedules.forEach --- */

  daySchedules.forEach((schedule) => {
    const cancelledClass = schedule.is_active ? "" : "cancelled";
    const cancelledBadge = schedule.is_active ? "" : '<span class="cancelled-badge">CANCELLED</span>';

    const timeDisplay = `${schedule.start_time.substring(0, 5)} - ${schedule.end_time.substring(0, 5)}`;
    
    let locationHTML = "";
    if (schedule.room) {
        const locationText = schedule.building ? `${schedule.room} - ${schedule.building}` : schedule.room;
        locationHTML = `
            <div class="info-item">
                <i class="fa-solid fa-location-dot"></i>
                <span>${locationText}</span>
            </div>`;
    }

    let onlineHTML = "";
    if (schedule.is_online) {
        if (schedule.online_meeting_url) {
            onlineHTML = `
            <div class="info-item">
                <i class="fa-solid fa-link"></i>
                <a href="${schedule.online_meeting_url}" target="_blank" style="color: #2196F3; text-decoration: none; word-break: break-all;">
                    ${schedule.online_meeting_url}
                </a>
                <span style="background: #4CAF50; color: white; padding: 2px 6px; border-radius: 3px; font-size: 10px; margin-left: 5px; height: fit-content;">ONLINE</span>
            </div>`;
        } else {
             onlineHTML = `
            <div class="info-item">
                <i class="fa-solid fa-video"></i>
                <span style="color: #2196F3;">Online Meeting</span>
            </div>`;
        }
    }

    let notesHTML = "";
    if (schedule.notes) {
        notesHTML = `
            <div class="info-item" style="align-items: flex-start;">
                <i class="fa-regular fa-note-sticky" style="margin-top: 3px;"></i>
                <span style="color: purple;">${schedule.notes}</span>
            </div>`;
    }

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
    
    let recurringInfoHTML = "";
    if (isRecurring) {
         recurringInfoHTML = `
                <div class="info-item" style="color: #9C27B0;">
                    <i class="fa-solid fa-calendar-days"></i>
                    <span>From ${schedule.effective_from} ${schedule.effective_to ? "to " + schedule.effective_to : "(ongoing)"}</span>
                </div>`;
    }

    const cancelButtonClass = schedule.is_active ? "btn-cancel-schedule" : "btn-restore";
    const cancelButtonText = schedule.is_active
      ? '<i class="fa-solid fa-ban"></i> Cancel'
      : '<i class="fa-solid fa-rotate-left"></i> Restore';

    schedulesHTML += `
        <div class="schedule-card ${cancelledClass}">
            <h4>${schedule.course_name || "Class ID: " + schedule.class_id}${typeBadge}${recurringBadge}${cancelledBadge}</h4>
            <div class="schedule-info">
                <div class="info-item">
                    <i class="fa-regular fa-clock"></i>
                    <span>${timeDisplay}</span>
                </div>
                
                <div class="info-item">
                    <i class="fa-solid fa-user"></i>
                    <span>${schedule.instructor_name || "Unknown Instructor"}</span>
                </div>

                ${locationHTML}
                ${onlineHTML}
                ${notesHTML}
                ${recurringInfoHTML}
            </div>
            <div class="schedule-actions">
                <button class="btn-edit" onclick="handleEditSchedule(${schedule.schedule_id})">
                    <i class="fa-solid fa-pen"></i> Edit
                </button>
                <button class="${cancelButtonClass}" onclick="handleToggleSchedule(${schedule.schedule_id})">
                    ${cancelButtonText}
                </button>
                <button class="btn-delete" onclick="handleDeleteSchedule(${schedule.schedule_id})">
                    <i class="fa-solid fa-trash"></i> Delete
                </button>
            </div>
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
      const hasActive = daySchedules.some((schedule) => schedule.is_active);
      const hasCancelled = daySchedules.some((schedule) => !schedule.is_active);

      if (hasActive) {
        scheduleClass = "has-schedule";
      } else if (hasCancelled) {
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

scheduleForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const payload = buildPayloadFromForm();

  try {
    if (editingScheduleId) {
      await updateScheduleRequest(editingScheduleId, payload);
    } else {
      await createScheduleRequest(payload);
    }
    closeModal();
    await refreshSchedules();
  } catch (error) {
    alert(error.message || "Unable to save schedule. Please try again.");
  }
});

prevBtn.addEventListener("click", () => {
  moveMonth(-1);
});

nextBtn.addEventListener("click", () => {
  moveMonth(1);
});

refreshScheduleBtn.addEventListener("click", () => {
  refreshSchedules();
});

addScheduleBtn.addEventListener("click", () => {
  openModal(false);
});

closeModalBtn.addEventListener("click", closeModal);
cancelBtn.addEventListener("click", closeModal);
modal.addEventListener("click", (event) => {
  if (event.target === modal) {
    closeModal();
  }
});

isRecurringCheckbox.addEventListener("change", toggleRecurringOptions);
isOnlineCheckbox.addEventListener("change", toggleOnlineUrlState);

window.handleEditSchedule = (scheduleId) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) {
    return;
  }
  openModal(true, schedule);
};

window.handleDeleteSchedule = async (scheduleId) => {
  if (!confirm("Are you sure you want to delete this schedule?")) {
    return;
  }

  try {
    await deleteScheduleRequest(scheduleId);
    await refreshSchedules();
  } catch (error) {
    alert(error.message || "Unable to delete schedule.");
  }
};

window.handleToggleSchedule = async (scheduleId) => {
  const schedule = getScheduleById(scheduleId);
  if (!schedule) {
    return;
  }

  try {
    await toggleScheduleRequest(scheduleId, !schedule.is_active);
    await refreshSchedules();
  } catch (error) {
    alert(error.message || "Unable to update schedule status.");
  }
};

(async () => {
  await refreshSchedules();
})();
