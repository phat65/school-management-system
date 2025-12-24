import { ConfirmModal } from '../../components/confirm-modal.js';

const edited = {};
const READ_ONLY_FIELDS = ["total_grade", "letter_grade", "gpa_value"];
let isEditingCell = false;

document.addEventListener("DOMContentLoaded", function() {
  const gradeTable = document.querySelector(".grade-table");
  
  if (gradeTable) {
    gradeTable.addEventListener("dblclick", handleCellEdit);
  } else {
    console.error("Grade table not found!");
  }
});

function handleCellEdit(e) {
  if (isEditingCell) {
    return;
  }

  const cell = e.target.closest(".editable");
  
  if (!cell) {
    return;
  }
  
  if (cell.querySelector("input, textarea")) {
    return;
  }

  if (READ_ONLY_FIELDS.includes(cell.dataset.field)) {
    return;
  }
  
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
  
  if (!isNotes) {
    input.select();
  }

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
        if (window.showToast) window.showToast('error', 'Điểm phải nằm trong khoảng 0 đến 20');
        else alert("Điểm phải nằm trong khoảng 0 đến 20");
        cell.innerText = currentValue === '-' ? '-' : currentValue;
        return;
      }
      const display = Math.round(n * 100) / 100;
      cell.innerText = Number.isInteger(display) ? display.toString() : display.toFixed(2);
      value = display;
    } else {
      cell.innerText = value || '-';
      value = value === '' ? null : value;
    }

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

window.saveAll = async function() {
  if (Object.keys(edited).length === 0) {
    if (window.showToast) {
      window.showToast('warning', 'Không có thay đổi nào để lưu');
    } else {
      alert("Không có thay đổi nào để lưu");
    }
    return;
  }

  ConfirmModal.show(
    `Bạn có chắc muốn lưu ${Object.keys(edited).length} thay đổi?`,
    async () => {
      const pathParts = window.location.pathname.split('/');
      const classId = pathParts[pathParts.indexOf('grade') + 1];

      if (!classId) {
        if (window.showToast) {
          window.showToast('error', 'Không tìm thấy classId');
        } else {
          alert("Không tìm thấy classId");
        }
        throw new Error('Class ID not found');
      }

      // Validate all grades
      for (const enrollmentId of Object.keys(edited)) {
        const row = edited[enrollmentId];
        for (const field of Object.keys(row)) {
          const v = row[field];
          if (v === null || v === '' || field === 'notes') continue;
          const n = Number(v);
          if (!Number.isFinite(n) || n < 0 || n > 20) {
            if (window.showToast) {
              window.showToast('error', 'Có giá trị điểm không hợp lệ (phải trong khoảng 0-20). Vui lòng kiểm tra lại.');
            } else {
              alert("Có giá trị điểm không hợp lệ (phải trong khoảng 0-20). Vui lòng kiểm tra lại.");
            }
            throw new Error('Invalid grade value');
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
          window.showToast('success', 'Lưu & tính lại điểm thành công!');
        } else {
          alert("Lưu & tính lại điểm thành công!");
        }
        
        // Clear edited state
        Object.keys(edited).forEach(key => delete edited[key]);
        
        // Remove edited class from cells
        document.querySelectorAll('.edited').forEach(cell => {
          cell.classList.remove('edited');
        });
        
        // Reload page after a short delay to show toast
        setTimeout(() => {
          location.reload();
        }, 1500);
      } else {
        if (window.showToast) {
          window.showToast('error', result.message || 'Cập nhật thất bại');
        } else {
          alert(result.message || "Cập nhật thất bại");
        }
        throw new Error(result.message || 'Update failed');
      }
    },
    'Lưu',
    'Xác nhận'
  );
}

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
});

window.confirmSaveWeights = function() {
  const inputs = document.querySelectorAll(".weight-input");
  let sum = 0;

  inputs.forEach((input) => {
    const weightPercent = parseFloat(input.value) || 0;
    sum += weightPercent;
  });

  if (Math.abs(sum - 100) > 0.1) {
    if (window.showToast) {
      window.showToast('error', 'Tổng trọng số phải bằng 100%');
    } else {
      alert("Tổng trọng số phải bằng 100%");
    }
    return;
  }

  ConfirmModal.show(
    "Bạn có chắc muốn lưu cấu hình trọng số điểm?",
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
    if (window.showToast) {
      window.showToast('error', 'Không tìm thấy classId');
    } else {
      alert("Không tìm thấy classId");
    }
    throw new Error('Class ID not found');
  }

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
    if (window.showToast) {
      window.showToast('success', 'Lưu trọng số & tính lại điểm thành công!');
    } else {
      alert("Lưu trọng số & tính lại điểm thành công!");
    }
    window.closeWeightModal();
    
    // Reload page after a short delay to show toast
    setTimeout(() => {
      location.reload();
    }, 1000);
  } else {
    if (window.showToast) {
      window.showToast('error', result.message || 'Cập nhật thất bại');
    } else {
      alert(result.message || "Cập nhật thất bại");
    }
    throw new Error(result.message || 'Update failed');
  }
}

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