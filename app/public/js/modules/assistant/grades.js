import { ConfirmModal } from '../../components/confirm-modal.js';

// --- Global State ---
const edited = {};
const READ_ONLY_FIELDS = ["attendance_grade", "total_grade", "letter_grade", "gpa_value"];
let isEditingCell = false;

// --- I18N Config  ---
const i18n = (window.i18nData && window.i18nData.gradeManager) || {
  validation: {
    range: "Điểm phải nằm trong khoảng 0 đến 20",
    noChanges: "Không có thay đổi nào để lưu",
    confirmSave: "Bạn có chắc muốn lưu %s thay đổi?",
    invalidId: "Không tìm thấy classId",
    invalidScore: "Có giá trị điểm không hợp lệ (0-20).",
    weightSum: "Tổng trọng số phải bằng 100%",
    confirmWeight: "Bạn có chắc muốn lưu cấu hình trọng số điểm?"
  },
  messages: {
    saveSuccess: "Lưu thành công!",
    saveError: "Lỗi khi lưu",
    weightSuccess: "Lưu trọng số thành công!",
    weightError: "Lỗi khi lưu trọng số",
    updateFailed: "Cập nhật thất bại"
  }
};

const formatString = (str, ...args) => str.replace(/%s/g, () => args.shift() || "");


function checkUploadStatus() {
  const urlParams = new URLSearchParams(window.location.search);
  const uploadStatus = urlParams.get('upload');
  if (uploadStatus) {
    let message = '';
    let type = 'info';
    switch(uploadStatus) {
      case 'success': message = 'Import thành công!'; type = 'success'; break;
      case 'error': message = 'Lỗi import file.'; type = 'error'; break;
      case 'invalid_file': message = 'File lỗi.'; type = 'error'; break;
      case 'wrong_class': message = 'Sai lớp.'; type = 'error'; break;
    }
    if (window.showToast) window.showToast(type, message);
    else alert(message);
    window.history.replaceState({}, document.title, window.location.pathname);
  }
}

document.addEventListener("DOMContentLoaded", function() {
  if (window.HAS_GRADE_SCRIPT_RUN) return;
  window.HAS_GRADE_SCRIPT_RUN = true;
  checkUploadStatus();

  const gradeTable = document.querySelector(".grade-table");
  if (gradeTable) {
    gradeTable.removeEventListener("dblclick", handleCellEdit);
    gradeTable.addEventListener("dblclick", handleCellEdit);
  }
  const weightInputs = document.querySelectorAll(".weight-input");
  weightInputs.forEach(input => input.addEventListener("input", updateTotalWeight));
});


function handleCellEdit(e) {
  if (isEditingCell) return;
  const cell = e.target.closest(".editable");
  if (!cell || cell.querySelector("input, textarea") || READ_ONLY_FIELDS.includes(cell.dataset.field)) return;

  isEditingCell = true;
  const isNotes = cell.dataset.field === "notes";
  const currentValue = cell.innerText.trim();
  const input = document.createElement(isNotes ? "textarea" : "input");
  
  if (!isNotes) { input.type = "number"; input.step = "0.01"; input.min = "0"; input.max = "20"; }
  input.value = currentValue === '-' ? '' : currentValue;
  input.className = "form-control form-control-sm";
  cell.innerHTML = ""; cell.appendChild(input); input.focus();
  if (!isNotes) input.select();

  let saved = false;
  const saveEdit = () => {
    if (saved) return; saved = true; isEditingCell = false;
    let value = input.value.trim().replace(',', '.');
    if (!isNotes && value !== '') {
      const n = parseFloat(value);
      if (!Number.isFinite(n) || n < 0 || n > 20) {
        const msg = i18n.validation.range;
        if (window.showToast) window.showToast('error', msg); else alert(msg);
        cell.innerText = currentValue; return;
      }
      cell.innerText = Number.isInteger(n) ? n.toString() : n.toFixed(2);
      value = n;
    } else {
      cell.innerText = value || '-'; value = value === '' ? null : value;
    }
    if (!edited[cell.dataset.id]) edited[cell.dataset.id] = {};
    edited[cell.dataset.id][cell.dataset.field] = value;
    cell.classList.add("edited");
  };
  input.addEventListener("blur", saveEdit, { once: true });
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !isNotes) { e.preventDefault(); input.blur(); }
    else if (e.key === "Escape") { e.preventDefault(); cancelEdit(); }
  });
  const cancelEdit = () => { if (saved) return; saved = true; isEditingCell = false; cell.innerText = currentValue; };
}


window.saveAll = async function() {
  const count = Object.keys(edited).length;
  if (count === 0) {
    if (window.showToast) window.showToast('info', i18n.validation.noChanges);
    else alert(i18n.validation.noChanges);
    return;
  }


  const confirmMsg = formatString(i18n.validation.confirmSave, count);

  ConfirmModal.show(
    confirmMsg,
    async () => {
      const pathParts = window.location.pathname.split('/');
      const classId = pathParts[pathParts.indexOf('grade') + 1];
      if (!classId) throw new Error('Class ID not found');

      // Validate lại
      for (const eid of Object.keys(edited)) {
        const row = edited[eid];
        for (const f of Object.keys(row)) {
          const v = row[f];
          if (v === null || v === '' || f === 'notes') continue;
          const n = Number(v);
          if (!Number.isFinite(n) || n < 0 || n > 20) {
             if (window.showToast) window.showToast('error', i18n.validation.invalidScore);
             else alert(i18n.validation.invalidScore);
             throw new Error('Invalid grade');
          }
        }
      }

      try {
        const res = await apiClient.post("/assistant/grades/bulk-update", {
          classId,
          updates: edited
        });
        const result = await res.json();
        if (!res.ok) {
          throw new Error(result.message || i18n.messages.saveError);
        }
        if (result.success) {
          if (window.showToast) window.showToast('success', i18n.messages.saveSuccess);
          else alert(i18n.messages.saveSuccess);
          for (const k in edited) delete edited[k];
          document.querySelectorAll('.edited').forEach(c => c.classList.remove('edited'));
          setTimeout(() => location.reload(), 1000);
        } else {
          if (window.showToast) window.showToast('error', result.message || i18n.messages.saveError);
          else alert(result.message || i18n.messages.saveError);
        }
      } catch (err) {
        console.error(err);
        if (window.showToast) window.showToast('error', err.message || i18n.messages.saveError);
        else alert(err.message || i18n.messages.saveError);
      }
    },
    null, 
    null  
  );
}

// --- Weight ---
window.openWeightModal = function() {
  const modal = document.getElementById("weightModal");
  if (modal) { modal.classList.add("show"); updateTotalWeight(); }
}
window.closeWeightModal = function() {
  const modal = document.getElementById("weightModal");
  if (modal) modal.classList.remove("show");
}
function updateTotalWeight() {
  const inputs = document.querySelectorAll(".weight-input");
  let total = 0;
  inputs.forEach(i => total += (parseFloat(i.value) || 0));
  const el = document.getElementById("totalWeight");
  if (el) {
      el.textContent = total.toFixed(0);
      el.style.color = Math.abs(total - 100) > 0.1 ? "#dc3545" : "#28a745";
  }
}
window.confirmSaveWeights = function() {
  const inputs = document.querySelectorAll(".weight-input");
  let sum = 0;
  inputs.forEach(i => sum += (parseFloat(i.value) || 0));
  if (Math.abs(sum - 100) > 0.1) {
    if (window.showToast) window.showToast('error', i18n.validation.weightSum);
    else alert(i18n.validation.weightSum);
    return;
  }

  ConfirmModal.show(
    i18n.validation.confirmWeight,
    saveWeights,
    null, 
    null  
  );
}

async function saveWeights() {
  const inputs = document.querySelectorAll(".weight-input");
  const components = [];
  inputs.forEach(input => {
    components.push({
      component_id: input.dataset.id,
      component_type: input.dataset.type,
      weight: (parseFloat(input.value) || 0) / 100
    });
  });
  const pathParts = window.location.pathname.split('/');
  const classId = pathParts[pathParts.indexOf('grade') + 1];

  try {
    const res = await apiClient.post("/assistant/grades/weights/update", {
      classId,
      components
    });
    const result = await res.json();
    if (!res.ok) {
      throw new Error(result.message || i18n.messages.weightError);
    }
    if (result.success) {
      if (window.showToast) window.showToast('success', i18n.messages.weightSuccess);
      else alert(i18n.messages.weightSuccess);
      window.closeWeightModal();
      setTimeout(() => location.reload(), 1000);
    } else {
      if (window.showToast) window.showToast('error', result.message || i18n.messages.updateFailed);
      else alert(result.message || i18n.messages.updateFailed);
    }
  } catch (error) {
    console.error(error);
    if (window.showToast) window.showToast('error', error.message || i18n.messages.weightError);
    else alert(error.message || i18n.messages.weightError);
  }
}

document.addEventListener("click", (e) => {
  const modal = document.getElementById("weightModal");
  if (modal && e.target === modal) window.closeWeightModal();
});
document.addEventListener("keydown", (e) => {
  const modal = document.getElementById("weightModal");
  if (e.key === "Escape" && modal && modal.classList.contains("show")) window.closeWeightModal();
});