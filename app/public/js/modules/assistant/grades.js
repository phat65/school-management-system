const edited = {};
const READ_ONLY_FIELDS = ["total_grade", "letter_grade", "gpa_value"];

// [I18N CONFIG]
// Lấy dữ liệu từ EJS truyền xuống, hoặc dùng fallback nếu chưa load kịp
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

// Hàm format string
const formatString = (str, ...args) => str.replace(/%s/g, () => args.shift() || "");

document.addEventListener("DOMContentLoaded", function() {
  console.log("Grade management script loaded");
  
  const gradeTable = document.querySelector(".grade-table");
  
  if (gradeTable) {
    gradeTable.addEventListener("dblclick", handleCellEdit);
    console.log("Double-click listener attached to grade table");
  } else {
    console.error("Grade table not found!");
  }
});

function handleCellEdit(e) {
  const cell = e.target.closest(".editable");
  
  if (!cell) {
    console.log("Not an editable cell");
    return;
  }
  
  if (cell.querySelector("input, textarea")) {
    console.log("Cell already being edited");
    return;
  }

  if (READ_ONLY_FIELDS.includes(cell.dataset.field)) {
    console.log("Read-only field, cannot edit");
    return;
  }

  console.log("Editing cell:", cell.dataset.field);
  
  const isNotes = cell.dataset.field === "notes";
  const currentValue = cell.innerText.trim();
  
  const input = document.createElement(isNotes ? "textarea" : "input");
  
  if (!isNotes) {
    input.type = "number";
    input.step = "0.01";
    input.min = "0";
    input.max = "20";
  }

  input.value = currentValue;
  input.className = "form-control form-control-sm";
  
  cell.innerHTML = "";
  cell.appendChild(input);
  input.focus();
  
  if (!isNotes) {
    input.select();
  }

  const saveEdit = () => {
    let value = input.value.trim();
    if (typeof value === 'string') value = value.replace(',', '.');

    if (!isNotes && value !== '') {
      const n = parseFloat(value);
      if (!Number.isFinite(n) || n < 0 || n > 20) {
        if (window.showToast) window.showToast('error', i18n.validation.range);
        else alert(i18n.validation.range);
        cell.innerText = currentValue;
        return;
      }
      const display = Math.round(n * 100) / 100;
      cell.innerText = Number.isInteger(display) ? display.toString() : display.toFixed(2);
      value = display;
    } else {
      cell.innerText = value;
      value = value === '' ? null : value;
    }

    if (!edited[cell.dataset.id]) {
      edited[cell.dataset.id] = {};
    }
    edited[cell.dataset.id][cell.dataset.field] = value === null ? null : value;
    cell.classList.add("edited");
    
    console.log("Saved edit:", cell.dataset.field, "=", value);
    console.log("Current edited state:", edited);
  };

  input.addEventListener("blur", saveEdit);
  
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !isNotes) {
      e.preventDefault();
      saveEdit();
      input.blur();
    } else if (e.key === "Escape") {
      cell.innerText = currentValue;
      input.blur();
    }
  });
}

async function saveAll() {
  if (Object.keys(edited).length === 0) {
    // [FIX] Dùng i18n
    if (window.showToast) window.showToast('info', i18n.validation.noChanges);
    else alert(i18n.validation.noChanges);
    return;
  }

  // [FIX] Dùng i18n formatString
  if (!confirm(formatString(i18n.validation.confirmSave, Object.keys(edited).length))) {
    return;
  }

  const pathParts = window.location.pathname.split('/');
  const classId = pathParts[pathParts.indexOf('grade') + 1];

  if (!classId) {
    // [FIX] Dùng i18n
    alert(i18n.validation.invalidId);
    return;
  }

  console.log("Saving all changes for class:", classId);
  console.log("Updates:", edited);

  try {
    for (const enrollmentId of Object.keys(edited)) {
      const row = edited[enrollmentId];
      for (const field of Object.keys(row)) {
        const v = row[field];
        if (v === null || v === '') continue;
        const n = Number(v);
        if (!Number.isFinite(n) || n < 0 || n > 20) {
          if (window.showToast) {
            window.showToast('error', i18n.validation.invalidScore);
          } else {
            alert(i18n.validation.invalidScore);
          }
          return;
        }
      }
    }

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
      if (window.showToast) {
        window.showToast('success', i18n.messages.saveSuccess);
      } else {
        alert(i18n.messages.saveSuccess);
      }
      // Reload sau 1s để người dùng đọc thông báo
      setTimeout(() => location.reload(), 1000);
    } else {
        if (window.showToast) window.showToast('error', result.message || i18n.messages.saveError);
        else alert(result.message || i18n.messages.saveError);
    }
  } catch (error) {
    console.error("Error saving grades:", error);
    if (window.showToast) window.showToast('error', i18n.messages.saveError);
    else alert(i18n.messages.saveError);
  }
}

function openWeightModal() {
  const modal = document.getElementById("weightModal");
  if (modal) {
    modal.classList.add("show");
    updateTotalWeight();
  }
}

function closeWeightModal() {
  const modal = document.getElementById("weightModal");
  if (modal) {
    modal.classList.remove("show");
  }
}

function updateTotalWeight() {
  const inputs = document.querySelectorAll(".weight-input");
  let total = 0;

  inputs.forEach((input) => {
    const value = parseFloat(input.value) || 0;
    total += value;
  });

  const totalElement = document.getElementById("totalWeight");
  if (totalElement) {
    totalElement.textContent = total.toFixed(0);
    
    if (Math.abs(total - 100) > 0.1) {
      totalElement.style.color = "#dc3545";
    } else {
      totalElement.style.color = "#28a745";
    }
  }
}

document.addEventListener("DOMContentLoaded", () => {
  const weightInputs = document.querySelectorAll(".weight-input");
  weightInputs.forEach((input) => {
    input.addEventListener("input", updateTotalWeight);
  });
  
  console.log("Weight inputs initialized:", weightInputs.length);
});

function confirmSaveWeights() {
  // [FIX] Dùng i18n
  if (!confirm(i18n.validation.confirmWeight)) {
    return;
  }
  saveWeights();
}

async function saveWeights() {
  const inputs = document.querySelectorAll(".weight-input");
  let sum = 0;
  const components = [];

  inputs.forEach((input) => {
    const weightPercent = parseFloat(input.value) || 0;
    const weight = weightPercent / 100;

    sum += weight;

    components.push({
      component_id: input.dataset.id,
      component_type: input.dataset.type,
      weight: weight
    });
  });

  if (Math.abs(sum - 1) > 0.01) {
    // [FIX] Dùng i18n
    if (window.showToast) window.showToast('error', i18n.validation.weightSum);
    else alert(i18n.validation.weightSum);
    return;
  }

  const pathParts = window.location.pathname.split('/');
  const classId = pathParts[pathParts.indexOf('grade') + 1];

  if (!classId) {
    alert(i18n.validation.invalidId);
    return;
  }

  console.log("Saving weights for class:", classId);
  console.log("Components:", components);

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
      closeWeightModal();
      location.reload();
    } else {
      if (window.showToast) window.showToast('error', result.message || i18n.messages.updateFailed);
      else alert(result.message || i18n.messages.updateFailed);
    }
  } catch (error) {
    console.error("Error saving weights:", error);
    if (window.showToast) window.showToast('error', i18n.messages.weightError);
    else alert(i18n.messages.weightError);
  }
}

document.addEventListener("click", (e) => {
  const modal = document.getElementById("weightModal");
  if (modal && e.target === modal) {
    closeWeightModal();
  }
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    closeWeightModal();
  }
});

// [QUAN TRỌNG] Gán các hàm vào window để HTML onclick có thể gọi được
window.openWeightModal = openWeightModal;
window.closeWeightModal = closeWeightModal;
window.saveAll = saveAll;
window.confirmSaveWeights = confirmSaveWeights;

console.log("Grade management script initialized");