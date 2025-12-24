document.addEventListener("DOMContentLoaded", function() {
    // [FIX QUAN TRỌNG] Ngăn chặn chạy 2 lần (Singleton Pattern)
    if (window.HAS_GRADE_SCRIPT_RUN) return;
    window.HAS_GRADE_SCRIPT_RUN = true;

    // --- 1. KHAI BÁO BIẾN ---
    const edited = {};
    const READ_ONLY_FIELDS = ["total_grade", "letter_grade", "gpa_value"];

    // [I18N CONFIG]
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

    // --- 2. LOGIC KHỞI TẠO ---
    console.log("Grade management script loaded safely");
    
    const gradeTable = document.querySelector(".grade-table");
    
    if (gradeTable) {
        // Xóa listener cũ (nếu có) để tránh double click bị chồng chéo
        gradeTable.removeEventListener("dblclick", handleCellEdit);
        gradeTable.addEventListener("dblclick", handleCellEdit);
    }

    const weightInputs = document.querySelectorAll(".weight-input");
    weightInputs.forEach((input) => {
        input.removeEventListener("input", updateTotalWeight);
        input.addEventListener("input", updateTotalWeight);
    });

    // --- 3. CÁC HÀM XỬ LÝ (FUNCTION DEFINITIONS) ---

    function handleCellEdit(e) {
        const cell = e.target.closest(".editable");
        
        if (!cell) return;
        if (cell.querySelector("input, textarea")) return;
        if (READ_ONLY_FIELDS.includes(cell.dataset.field)) return;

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
        
        // Clear cell và thêm input
        cell.innerHTML = "";
        cell.appendChild(input);
        input.focus();
        
        if (!isNotes) input.select();

        const saveEdit = () => {
            let value = input.value.trim();
            // Chuẩn hóa dấu phẩy thành chấm
            if (typeof value === 'string') value = value.replace(',', '.');

            if (!isNotes && value !== '') {
                const n = parseFloat(value);
                // Validate điểm số
                if (!Number.isFinite(n) || n < 0 || n > 20) {
                    const msg = i18n.validation.range;
                    window.showToast ? window.showToast('error', msg) : alert(msg);
                    cell.innerText = currentValue; // Revert về giá trị cũ
                    return; // [QUAN TRỌNG] Không lưu vào biến edited
                }
                const display = Math.round(n * 100) / 100;
                cell.innerText = Number.isInteger(display) ? display.toString() : display.toFixed(2);
                value = display;
            } else {
                cell.innerText = value;
                value = value === '' ? null : value;
            }

            // [QUAN TRỌNG] Lưu thay đổi vào biến edited
            const rowId = cell.dataset.id;
            const field = cell.dataset.field;
            
            if (rowId && field) {
                if (!edited[rowId]) {
                    edited[rowId] = {};
                }
                edited[rowId][field] = value === null ? null : value;
                cell.classList.add("edited");
                console.log("Updated edited object:", edited); // Debug log
            } else {
                console.error("Missing data-id or data-field on cell", cell);
            }
        };

        input.addEventListener("blur", saveEdit);
        input.addEventListener("keydown", (e) => {
            if (e.key === "Enter" && !isNotes) {
                e.preventDefault();
                input.blur(); // Blur sẽ kích hoạt saveEdit
            } else if (e.key === "Escape") {
                cell.innerText = currentValue; // Hủy bỏ
            }
        });
    }

    async function saveAll() {
        // Debug: Kiểm tra xem biến edited có dữ liệu không
        console.log("Saving changes...", edited);

        if (Object.keys(edited).length === 0) {
            const msg = i18n.validation.noChanges;
            window.showToast ? window.showToast('info', msg) : alert(msg);
            return;
        }

        if (!confirm(formatString(i18n.validation.confirmSave, Object.keys(edited).length))) {
            return;
        }

        const pathParts = window.location.pathname.split('/');
        const classId = pathParts[pathParts.indexOf('grade') + 1];

        if (!classId) {
            alert(i18n.validation.invalidId);
            return;
        }

        try {
            // Validate lần cuối
            for (const enrollmentId of Object.keys(edited)) {
                const row = edited[enrollmentId];
                for (const field of Object.keys(row)) {
                    const v = row[field];
                    if (v === null || v === '') continue;
                    const n = Number(v);
                    if (!Number.isFinite(n) || n < 0 || n > 20) {
                        const msg = i18n.validation.invalidScore;
                        window.showToast ? window.showToast('error', msg) : alert(msg);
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
                window.showToast ? window.showToast('success', i18n.messages.saveSuccess) : alert(i18n.messages.saveSuccess);
                setTimeout(() => location.reload(), 1000);
            } else {
                const msg = result.message || i18n.messages.saveError;
                window.showToast ? window.showToast('error', msg) : alert(msg);
            }
        } catch (error) {
            console.error("Error saving grades:", error);
            window.showToast ? window.showToast('error', i18n.messages.saveError) : alert(i18n.messages.saveError);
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
        if (modal) modal.classList.remove("show");
    }

    function updateTotalWeight() {
        const inputs = document.querySelectorAll(".weight-input");
        let total = 0;
        inputs.forEach((input) => total += (parseFloat(input.value) || 0));

        const totalElement = document.getElementById("totalWeight");
        if (totalElement) {
            totalElement.textContent = total.toFixed(0);
            totalElement.style.color = (Math.abs(total - 100) > 0.1) ? "#dc3545" : "#28a745";
        }
    }

    function confirmSaveWeights() {
        if (!confirm(i18n.validation.confirmWeight)) return;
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
            const msg = i18n.validation.weightSum;
            window.showToast ? window.showToast('error', msg) : alert(msg);
            return;
        }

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
                body: JSON.stringify({ classId: classId, components: components })
            });
            const result = await response.json();

            if (result.success) {
                window.showToast ? window.showToast('success', i18n.messages.weightSuccess) : alert(i18n.messages.weightSuccess);
                closeWeightModal();
                location.reload();
            } else {
                const msg = result.message || i18n.messages.updateFailed;
                window.showToast ? window.showToast('error', msg) : alert(msg);
            }
        } catch (error) {
            console.error("Error saving weights:", error);
            window.showToast ? window.showToast('error', i18n.messages.weightError) : alert(i18n.messages.weightError);
        }
    }

    // Event listeners phụ
    document.addEventListener("click", (e) => {
        const modal = document.getElementById("weightModal");
        if (modal && e.target === modal) closeWeightModal();
    });

    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") closeWeightModal();
    });

    // [QUAN TRỌNG] Gán các hàm vào window để HTML onclick gọi được
    window.openWeightModal = openWeightModal;
    window.closeWeightModal = closeWeightModal;
    window.saveAll = saveAll;
    window.confirmSaveWeights = confirmSaveWeights;
});