// ==================================================
// 1. QUẢN LÝ VAI TRÒ (Giả lập đăng nhập)
// ==================================================

function loginAs(role) {
    console.log("Đăng nhập với vai trò:", role);
    localStorage.setItem('userRole', role);
    location.reload();
}

function initializeUIForRole() {
    // 1. Thiết lập vai trò
    const currentRole = localStorage.getItem('userRole') || 'student';
    document.body.className = currentRole;
    
    // 2. Khởi tạo các chức năng giao diện
    initializePageSwitcher();
    initializeLanguageSwitcher(); 
    initializeSidebarToggle(); 
    
    // 3. Tải ngôn ngữ đã lưu
    loadSavedLanguage();

    // 4. Khởi tạo chức năng Upload Excel (MỚI)
    setupExcelUpload();
}

// ==================================================
// 2. QUẢN LÝ SIDEBAR (Thu gọn / Mở rộng)
// ==================================================

function initializeSidebarToggle() {
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function() {
            document.body.classList.toggle('sidebar-collapsed');
        });
    }
}

// ==================================================
// 3. QUẢN LÝ CHUYỂN TRANG (Single Page App)
// ==================================================

function initializePageSwitcher() {
    const allPageLinks = document.querySelectorAll('.sidebar a[data-target], .sidebar-logo-container a[data-target]');
    
    allPageLinks.forEach(link => {
        link.addEventListener('click', function(event) {
            event.preventDefault(); 
            const targetId = this.getAttribute('data-target');
            if (!targetId) return;

            // 1. Chuyển nội dung trang
            const currentActivePage = document.querySelector('.page-content.active');
            if (currentActivePage) currentActivePage.classList.remove('active');
            
            const newActivePage = document.getElementById(targetId);
            if (newActivePage) newActivePage.classList.add('active');

            // 2. Cập nhật trạng thái active trên menu sidebar
            const currentActiveNavItem = document.querySelector('.nav-item.active');
            if (currentActiveNavItem) currentActiveNavItem.classList.remove('active');
            
            const newMatchingNavItem = document.querySelector(`.nav-list a[data-target="${targetId}"]`);
            if (newMatchingNavItem) {
                newMatchingNavItem.closest('li').classList.add('active');
            }
        });
    });

    // Kích hoạt trang đầu tiên
    const activePage = document.querySelector('.page-content.active');
    if (!activePage) {
        const firstLink = document.querySelector('.nav-item a[data-target]');
        if (firstLink) firstLink.click();
    }
}

// ==================================================
// 4. QUẢN LÝ ĐA NGÔN NGỮ (i18n)
// ==================================================

async function changeLanguage(lang) {
    try {
        const response = await fetch(`lang/${lang}.json`);
        if (!response.ok) throw new Error("Không tìm thấy file ngôn ngữ");
        
        const translations = await response.json();
        const elementsToTranslate = document.querySelectorAll('[data-i18n-key]');

        elementsToTranslate.forEach(element => {
            const key = element.getAttribute('data-i18n-key');
            const translation = translations[key];
            
            if (translation) {
                if (element.tagName === 'INPUT') {
                    element.placeholder = translation;
                } else {
                    element.innerText = translation; // Sẽ thay thế nội dung text
                    // Lưu ý: Nếu có thẻ con bên trong (như <br>), cần xử lý riêng nếu muốn giữ lại
                }
            }
        });

        localStorage.setItem('language', lang);
        updateLanguageSwitcherVisuals(lang);
        
    } catch (error) {
        console.error("Lỗi khi tải ngôn ngữ:", error);
    }
}

function loadSavedLanguage() {
    const savedLang = localStorage.getItem('language') || 'vi'; 
    changeLanguage(savedLang);
}

function updateLanguageSwitcherVisuals(lang) {
    const currentFlag = document.getElementById('current-flag');
    const currentLang = document.getElementById('current-lang');
    
    if (currentFlag && currentLang) {
        if (lang === 'vi') {
            currentFlag.src = 'https://upload.wikimedia.org/wikipedia/commons/2/21/Flag_of_Vietnam.svg';
            currentLang.innerText = 'VN';
        } else {
            currentFlag.src = 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Flag_of_the_United_Kingdom_%281-2%29.svg/1200px-Flag_of_the_United_Kingdom_%281-2%29.svg.png';
            currentLang.innerText = 'EN';
        }
    }
}

function initializeLanguageSwitcher() {
    const trigger = document.getElementById('language-trigger');
    const dropdownMenu = document.getElementById('language-dropdown-menu');
    
    if (!trigger || !dropdownMenu) return;

    trigger.addEventListener('click', function(event) {
        event.stopPropagation();
        dropdownMenu.classList.toggle('active');
    });

    const dropdownItems = dropdownMenu.querySelectorAll('.dropdown-item');
    dropdownItems.forEach(item => {
        item.addEventListener('click', function(event) {
            event.preventDefault();
            const lang = this.getAttribute('data-lang');
            changeLanguage(lang);
            dropdownMenu.classList.remove('active');
        });
    });

    window.addEventListener('click', function() {
        if (dropdownMenu.classList.contains('active')) {
            dropdownMenu.classList.remove('active');
        }
    });
}

// ==================================================
// 5. XỬ LÝ FILE EXCEL VÀ HIỂN THỊ BẢNG ĐIỂM (MỚI)
// ==================================================

function setupExcelUpload() {
    const excelInput = document.getElementById('excel-upload');
    if (excelInput) {
        excelInput.addEventListener('change', handleFileUpload);
    }
}

function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // Hiển thị tên file đã chọn
    const fileNameDisplay = document.getElementById('file-name');
    if(fileNameDisplay) fileNameDisplay.innerText = file.name;

    const reader = new FileReader();

    reader.onload = function(e) {
        const data = new Uint8Array(e.target.result);
        // Đọc workbook từ dữ liệu nhị phân
        const workbook = XLSX.read(data, {type: 'array'});

        // Lấy sheet đầu tiên
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];

        // Chuyển đổi sheet thành JSON
        const jsonData = XLSX.utils.sheet_to_json(worksheet);
        
        // Gọi hàm vẽ bảng với dữ liệu vừa đọc được
        renderExcelDataToTable(jsonData);
    };

    reader.readAsArrayBuffer(file);
}

function renderExcelDataToTable(data) {
    // Chọn container mới thay vì tbody cũ
    const container = document.getElementById('results-container');
    if (!container) return;

    // 1. Nhóm dữ liệu theo Học kỳ (Giống cũ)
    const groupedData = {};
    data.forEach(row => {
        const semester = row.HocKy || "Học kỳ không xác định";
        if (!groupedData[semester]) {
            groupedData[semester] = [];
        }
        groupedData[semester].push(row);
    });

    // 2. Xóa nội dung cũ (thông báo "chưa chọn file")
    container.innerHTML = "";
    
    // Kiểm tra nếu không có dữ liệu
    if (Object.keys(groupedData).length === 0) {
        container.innerHTML = '<div style="text-align: center; padding: 20px;">File không có dữ liệu hợp lệ.</div>';
        return;
    }

    // 3. Tạo từng khối bảng cho mỗi học kỳ
    for (const semesterName in groupedData) {
        const courses = groupedData[semesterName];

        // Tạo Header cho khối học kỳ
        let blockHTML = `
            <div class="semester-block">
                <div class="semester-header">
                    <i class="fa-solid fa-layer-group" style="color: #30408b;"></i>
                    <h3>${semesterName}</h3>
                </div>
                
                <div class="table-responsive">
                    <table class="semester-table">
                        <thead>
                            <tr>
                                <th style="width: 50px;">STT</th>
                                <th style="width: 120px;">Mã môn</th>
                                <th>Tên môn học</th>
                                <th style="width: 100px; text-align: center;">Số TC</th>
                                <th style="width: 250px;">Kết quả học tập</th>
                            </tr>
                        </thead>
                        <tbody>
        `;

        // Tạo dòng cho từng môn học
        courses.forEach(course => {
            // Xử lý hiển thị điểm
            let gradesHtml = "";
            
            // Kiểm tra nếu có điểm số
            if (course.DiemSo !== undefined && course.DiemSo !== "") {
                gradesHtml = `
                    <ul class="grade-list">
                        <li>Điểm HP: <strong>${course.DiemSo}</strong></li>
                        <li>Điểm chữ: <strong>${course.DiemChu || ''}</strong></li>
                        <li>Xếp loại: <span style="color: ${course.XepLoai === 'Đạt' ? 'green' : 'red'}; font-weight:bold;">${course.XepLoai || ''}</span></li>
                    </ul>
                `;
            } else {
                gradesHtml = `<span style="color: #999; font-style: italic;">Chưa có điểm</span>`;
            }

            blockHTML += `
                <tr>
                    <td>${course.STT || ''}</td>
                    <td><strong>${course.MaMon || ''}</strong></td>
                    <td>${course.TenMon || ''}</td>
                    <td style="text-align: center;">${course.TinChi || ''}</td>
                    <td>${gradesHtml}</td>
                </tr>
            `;
        });

        // Đóng thẻ bảng và div
        blockHTML += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        // Thêm khối vừa tạo vào container chính
        container.innerHTML += blockHTML;
    }
}

// ==================================================
// 6. KHỞI CHẠY (ENTRY POINT)
// ==================================================
document.addEventListener("DOMContentLoaded", initializeUIForRole);