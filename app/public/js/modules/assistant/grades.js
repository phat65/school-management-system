import { ConfirmModal } from '../../components/confirm-modal.js';

// --- Global State ---
const edited = {};
const READ_ONLY_FIELDS = ["attendance_grade", "total_grade", "letter_grade", "gpa_value"];
let isEditingCell = false; // Prevent double edit triggers

// --- I18N Config ---
const i18n = (window.i18nData && window.i18nData.gradeManager) || {
  validation: {
    range: "Điểm phải nằm trong khoảng 0 đến 20",
    noChanges: "Không có thay đổi nào để lưu",
    confirmSave: "Bạn có chắc muốn lưu %s thay đổi?",
    invalidId: "Không tìm thấy classId",
    invalidScore: "Có giá trị điểm không hợp lệ (phải trong khoảng 0-20). Vui lòng kiểm tra lại.",
    weightSum: "Tổng trọng số phải bằng 100%",
    confirmWeight: "Bạn có chắc muốn lưu cấu hình trọng số điểm?"
  },
  messages: {
    saveSuccess: "Lưu & tính lại điểm thành công!",
    saveError: "Đã xảy ra lỗi khi lưu điểm",
    weightSuccess: "Lưu trọng số & tính lại điểm thành công!",
    weightError: "Đã xảy ra lỗi khi lưu trọng số",
    updateFailed: "Cập nhật thất bại"
  }
};

const formatString = (str, ...args) => str.replace(/%s/g, () => args.shift() || "");

// --- Check URL params for Excel upload status ---
function checkUploadStatus() {
  const urlParams = new URLSearchParams(window.location.search);
  const uploadStatus = urlParams.get('upload');
  
  if (uploadStatus) {
    let message = '';
    let type = 'info';
    
    switch(uploadStatus) {
      case 'success':
        message = 'Import điểm từ Excel thành công!';
        type = 'success';
        break;
      case 'error':
        message = 'Đã xảy ra lỗi khi import điểm từ Excel. Vui lòng kiểm tra lại file.';
        type = 'error';
        break;
      case 'invalid_file':
        message = 'File Excel không hợp lệ. Vui lòng tải file mẫu và nhập đúng định dạng.';
        type = 'error';
        break;
      case 'wrong_class':
        message = 'File Excel không khớp với lớp học này. Vui lòng kiểm tra lại CLASS_ID trong file.';
        type = 'error';
        break;
      default:
        return;
    }
    
    if (window.showToast) {
      window.showToast(type, message);
    } else {
      alert(message);
    }
    
    // Clean URL by removing query params
    const cleanUrl = window.location.pathname;
    window.history.replaceState({}, document.title, cleanUrl);
  }
}

document.addEventListener("DOMContentLoaded", function() {
  if (window.HAS_GRADE_SCRIPT_RUN) return;
  window.HAS_GRADE_SCRIPT_RUN = true;

  console.log("Grade management script initialized");
  
  // Check upload status from URL params
  checkUploadStatus();

  const gradeTable = document.querySelector(".grade-table");
  if (gradeTable) {
    gradeTable.removeEventListener("dblclick", handleCellEdit); // Clean up old listeners
    gradeTable.addEventListener("dblclick", handleCellEdit);
  }

  // Weight Inputs Listener
  const weightInputs = document.querySelectorAll(".weight-input");
  weightInputs.forEach((input) => {
    input.addEventListener("input", updateTotalWeight);
  });
});

// --- 1. CELL EDITING LOGIC ---
function handleCellEdit(e) {
  if (isEditingCell) return;

  const cell = e.target.closest(".editable");
  if (!cell) return;
  if (cell.querySelector("input, textarea")) return;
  if (READ_ONLY_FIELDS.includes(cell.dataset.field)) return;

  isEditingCell = true;

  const isNotes = cell.dataset.field === "notes";
  const currentValue = cell.innerText.trim();

  const input = document.createElement(isNotes ? "textarea" : "input");

  if (!isNotes) {
    input.type = "number";
    input.step = "0.01";
    input.min = "0";
    input.max = "20";
  }

  input.value = currentValue === '-' ? '' : currentValue;
  input.className = "form-control form-control-sm";

  cell.innerHTML = "";
  cell.appendChild(input);
  input.focus();

  if (!isNotes) input.select();

  let saved = false;

  const saveEdit = () => {
    if (saved) return;
    saved = true;
    isEditingCell = false;

    let value = input.value.trim();
    if (typeof value === 'string') value = value.replace(',', '.');

    if (!isNotes && value !== '') {
      const n = parseFloat(value);
      if (!Number.isFinite(n) || n < 0 || n > 20) {
        if (window.showToast) window.showToast('error', i18n.validation.range);
        else alert(i18n.validation.range);
        cell.innerText = currentValue === '-' ? '-' : currentValue; // Revert
        return;
      }
      const display = Math.round(n * 100) / 100;
      cell.innerText = Number.isInteger(display) ? display.toString() : display.toFixed(2);
      value = display;
    } else {
      cell.innerText = value || '-';
      value = value === '' ? null : value;
    }

    // Save to edited object
    if (!edited[cell.dataset.id]) {
      edited[cell.dataset.id] = {};
    }
    edited[cell.dataset.id][cell.dataset.field] = value === null ? null : value;
    cell.classList.add("edited");
  };

  const cancelEdit = () => {
    if (saved) return;
    saved = true;
    isEditingCell = false;
    cell.innerText = currentValue === '-' ? '-' : currentValue;
  };

  input.addEventListener("blur", saveEdit, { once: true });

  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !isNotes) {
      e.preventDefault();
      input.blur();
    } else if (e.key === "Escape") {
      e.preventDefault();
      cancelEdit();
    }
  });
}

// --- 2. SAVE ALL GRADES ---
window.saveAll = async function() {
  if (Object.keys(edited).length === 0) {
    if (window.showToast) window.showToast('info', i18n.validation.noChanges);
    else alert(i18n.validation.noChanges);
    return;
  }

  // Use ConfirmModal from HEAD for better UI
  ConfirmModal.show(
    formatString(i18n.validation.confirmSave, Object.keys(edited).length),
    async () => {
      const pathParts = window.location.pathname.split('/');
      const classId = pathParts[pathParts.indexOf('grade') + 1];

      if (!classId) {
        const msg = i18n.validation.invalidId;
        if (window.showToast) window.showToast('error', msg);
        else alert(msg);
        throw new Error('Class ID not found');
      }

      // Final Validation
      for (const enrollmentId of Object.keys(edited)) {
        const row = edited[enrollmentId];
        for (const field of Object.keys(row)) {
          const v = row[field];
          if (v === null || v === '' || field === 'notes') continue;
          const n = Number(v);
          if (!Number.isFinite(n) || n < 0 || n > 20) {
            const msg = i18n.validation.invalidScore;
            if (window.showToast) window.showToast('error', msg);
            else alert(msg);
            throw new Error('Invalid grade value');
          }
        }
      }

      try {
        const response = await fetch("/assistant/grades/bulk-update", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            classId: classId,
            updates: edited
          })
        });

        const result = await response.json();

        if (result.success) {
          if (window.showToast) window.showToast('success', i18n.messages.saveSuccess);
          else alert(i18n.messages.saveSuccess);

          // Clear state
          for (const key in edited) delete edited[key];
          document.querySelectorAll('.edited').forEach(c => c.classList.remove('edited'));

          setTimeout(() => location.reload(), 1000);
        } else {
          const msg = result.message || i18n.messages.saveError;
          if (window.showToast) window.showToast('error', msg);
          else alert(msg);
        }
      } catch (error) {
        console.error("Error saving grades:", error);
        if (window.showToast) window.showToast('error', i18n.messages.saveError);
      }
    },
    'Lưu',
    'Xác nhận'
  );
}

// --- 3. WEIGHT LOGIC ---

window.openWeightModal = function() {
  const modal = document.getElementById("weightModal");
  if (modal) {
    modal.classList.add("show");
    updateTotalWeight();
  }
}

window.closeWeightModal = function() {
  const modal = document.getElementById("weightModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function updateTotalWeight() {
  const inputs = document.querySelectorAll(".weight-input");
  let total = 0;

  inputs.forEach((input) => {
    total += (parseFloat(input.value) || 0);
  });

  const totalElement = document.getElementById("totalWeight");
  if (totalElement) {
    totalElement.textContent = total.toFixed(0);
    // Compare against 100 (percent) for display validation
    if (Math.abs(total - 100) > 0.1) {
      totalElement.style.color = "#dc3545";
    } else {
      totalElement.style.color = "#28a745";
    }
  }
}

window.confirmSaveWeights = function() {
  const inputs = document.querySelectorAll(".weight-input");
  let sum = 0;

  inputs.forEach((input) => {
    sum += (parseFloat(input.value) || 0);
  });

  if (Math.abs(sum - 100) > 0.1) {
    const msg = i18n.validation.weightSum;
    if (window.showToast) window.showToast('error', msg);
    else alert(msg);
    return;
  }

  ConfirmModal.show(
    i18n.validation.confirmWeight,
    saveWeights,
    'Lưu',
    'Xác nhận'
  );
}

async function saveWeights() {
  const inputs = document.querySelectorAll(".weight-input");
  const components = [];

  inputs.forEach((input) => {
    const weightPercent = parseFloat(input.value) || 0;
    // Normalize to 0-1 for backend
    const weight = weightPercent / 100;

    components.push({
      component_id: input.dataset.id,
      component_type: input.dataset.type,
      weight: weight
    });
  });

  const pathParts = window.location.pathname.split('/');
  const classId = pathParts[pathParts.indexOf('grade') + 1];

  if (!classId) {
    alert(i18n.validation.invalidId);
    return;
  }

  try {
    const response = await fetch("/assistant/grades/weights/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        classId: classId,
        components: components
      })
    });

    const result = await response.json();

    if (result.success) {
      if (window.showToast) window.showToast('success', i18n.messages.weightSuccess);
      else alert(i18n.messages.weightSuccess);
      
      window.closeWeightModal();
      setTimeout(() => location.reload(), 1000);
    } else {
      const msg = result.message || i18n.messages.updateFailed;
      if (window.showToast) window.showToast('error', msg);
      else alert(msg);
    }
  } catch (error) {
    console.error("Error saving weights:", error);
    if (window.showToast) window.showToast('error', i18n.messages.weightError);
  }
}

// Global Event Listeners for Modal Closing
document.addEventListener("click", (e) => {
  const modal = document.getElementById("weightModal");
  if (modal && e.target === modal) {
    window.closeWeightModal();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    const modal = document.getElementById("weightModal");
    if (modal && modal.classList.contains("show")) {
      window.closeWeightModal();
    }
  }
});