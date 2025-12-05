// File: public/js/modules/student/result.js

document.addEventListener('DOMContentLoaded', function() {
    // Chỉ chạy nếu đang ở trang có bảng điểm (để tránh lỗi ở các trang khác)
    if (document.getElementById('results-table-body')) {
        loadStudentResults();
    }
});

// --- 1. LẤY ID SINH VIÊN ---
function getCurrentStudentId() {
    // Lấy từ input hidden mà chúng ta sẽ đặt trong file EJS
    const input = document.getElementById('current-student-id');
    return input ? input.value : null;
}

let globalEnrollments = [];

// --- 2. HÀM GỌI API ---
async function loadStudentResults() {
    const studentId = getCurrentStudentId();
    const tableBody = document.getElementById('results-table-body');
    
    if (!tableBody) return;
    if (!studentId) {
        console.error("Không tìm thấy Student ID");
        return;
    }

    // Hiển thị trạng thái đang tải
    tableBody.innerHTML = '<tr><td colspan="9" class="text-center" style="padding:30px"><i class="fa-solid fa-spinner fa-spin"></i> Đang tải dữ liệu...</td></tr>';

    try {
        // Gọi API Backend (StudentController.getEnrollmentsByStudent)
        const response = await fetch(`/api/student/${studentId}/enrollments`);
        
        if (!response.ok) throw new Error('Lỗi kết nối Server');

        const data = await response.json();
        globalEnrollments = data;

        // Vẽ bảng và tính toán
        renderResultsTable(globalEnrollments);
        calculateOverview(globalEnrollments);
        generateSemesterOptions(globalEnrollments);
        
    } catch (err) {
        console.error("Lỗi:", err);
        tableBody.innerHTML = '<tr><td colspan="9" class="text-center text-danger" style="padding:30px">Chưa có dữ liệu điểm hoặc lỗi kết nối.</td></tr>';
    }
}

// --- 3. HÀM VẼ BẢNG (RENDER) ---
function renderResultsTable(enrollments) {
    const tableBody = document.getElementById('results-table-body');
    tableBody.innerHTML = '';

    if (!enrollments || enrollments.length === 0) {
        tableBody.innerHTML = '<tr><td colspan="9" class="text-center" style="padding:20px">Chưa có dữ liệu môn học.</td></tr>';
        return;
    }

    // Sắp xếp môn mới nhất lên đầu
    enrollments.sort((a, b) => {
        const dateA = new Date(a.semester?.start_date || 0);
        const dateB = new Date(b.semester?.start_date || 0);
        return dateB - dateA;
    });

    let currentSemester = "";

    const html = enrollments.map(item => {
        const course = item.course || {};
        const grades = item.grades || {};
        const semester = item.semester || {};
        const attendance = item.attendance || {};

        // Tạo dòng tiêu đề Học kỳ
        let semesterHeader = "";
        const fullSemName = `${semester.semester_name || ''} (${semester.academic_year || ''})`;

        if (fullSemName !== currentSemester && semester.semester_name) {
            currentSemester = fullSemName;
            semesterHeader = `
                <tr style="background-color: #e3f2fd; color: #0d47a1; font-weight: 600;">
                    <td colspan="9" style="padding: 10px 15px;">
                        <i class="fa-solid fa-calendar-days"></i> ${currentSemester}
                    </td>
                </tr>
            `;
        }

        // Badge trạng thái (Đạt/Trượt)
        const isPass = grades.passed;
        const badgeHtml = isPass 
            ? `<span style="background:#e8f5e9; color:#2e7d32; padding:4px 8px; border-radius:4px; font-size:0.85rem; font-weight:600;">Đạt</span>` 
            : `<span style="background:#ffebee; color:#c62828; padding:4px 8px; border-radius:4px; font-size:0.85rem; font-weight:600;">Học lại</span>`;

        const fmt = (v) => (v !== null && v !== undefined) ? v : "-";

        return `
            ${semesterHeader}
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding:12px;"><strong>${course.course_code || '-'}</strong></td>
                <td style="padding:12px;">${course.course_name || '-'}</td>
                <td class="text-center">${course.credits ?? '-'}</td>
                <td class="text-center">${attendance.rate ? attendance.rate + '%' : '-'}</td>
                <td class="text-center">${fmt(grades.midterm)}</td>
                <td class="text-center">${fmt(grades.final)}</td>
                <td class="text-center" style="font-weight:700; color:#0052cc;">${fmt(grades.total)}</td>
                <td class="text-center">${fmt(grades.letter)}</td>
                <td class="text-center">${badgeHtml}</td>
            </tr>
        `;
    }).join('');

    tableBody.innerHTML = html;
}

// --- 4. TÍNH TOÁN GPA TỔNG ---
function calculateOverview(enrollments) {
    let totalCredits = 0;
    let totalPoints = 0;
    let creditForGPA = 0;

    enrollments.forEach(item => {
        const credits = item.course?.credits || 0;
        const gpa = item.grades?.gpa || 0;
        const isPass = item.grades?.passed;

        // Tín chỉ tích lũy (chỉ tính môn Đạt)
        if (isPass) totalCredits += credits;
        
        // Tính GPA (chỉ tính môn có điểm tổng kết)
        if (item.grades?.total !== null) {
            totalPoints += (gpa * credits);
            creditForGPA += credits;
        }
    });

    const finalGPA = creditForGPA > 0 ? (totalPoints / creditForGPA).toFixed(2) : "0.00";

    // Cập nhật giao diện
    const gpaEl = document.getElementById('overall-gpa');
    const creditEl = document.getElementById('total-credits');
    const rankEl = document.getElementById('academic-rank');

    if (gpaEl) gpaEl.innerText = finalGPA;
    if (creditEl) creditEl.innerText = totalCredits;
    
    if (rankEl) {
        let rank = "Chưa xếp loại";
        if (finalGPA >= 3.6) rank = "Xuất sắc";
        else if (finalGPA >= 3.2) rank = "Giỏi";
        else if (finalGPA >= 2.5) rank = "Khá";
        else if (finalGPA >= 2.0) rank = "TB";
        else rank = "Yếu";
        rankEl.innerText = rank;
    }
}

// --- 5. BỘ LỌC HỌC KỲ ---
function generateSemesterOptions(enrollments) {
    const select = document.getElementById('semester-select');
    if (!select) return;

    const uniqueSemesters = [];
    const map = new Map();

    enrollments.forEach(item => {
        const semId = item.semester?.semester_id;
        if (semId && !map.has(semId)) {
            map.set(semId, true);
            uniqueSemesters.push({
                id: semId,
                name: item.semester.semester_name,
                year: item.semester.academic_year
            });
        }
    });

    select.innerHTML = '<option value="all">Tất cả học kỳ</option>';
    uniqueSemesters.forEach(sem => {
        const option = document.createElement('option');
        option.value = sem.id;
        option.innerText = `${sem.name} (${sem.year})`;
        select.appendChild(option);
    });

    select.onchange = function() {
        const selectedId = this.value;
        if (selectedId === 'all') {
            renderResultsTable(globalEnrollments);
        } else {
            const filtered = globalEnrollments.filter(e => e.semester?.semester_id == selectedId);
            renderResultsTable(filtered);
        }
    };
}