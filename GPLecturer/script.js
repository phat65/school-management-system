// ==================================================
// 1. QUẢN LÝ VAI TRÒ (Giả lập đăng nhập)
// ==================================================

function loginAs(role) {
    console.log("Đăng nhập với vai trò:", role);
    localStorage.setItem('userRole', role);
    location.reload();
}

function initializeUIForRole() {
    // 1. Thiết lập vai trò mặc định là teacher
    const currentRole = localStorage.getItem('userRole') || 'teacher';
    document.body.className = currentRole;
    
    // 2. Khởi tạo các chức năng giao diện
    initializePageSwitcher();
    initializeLanguageSwitcher(); 
    initializeSidebarToggle(); 
    
    // 3. Tải ngôn ngữ đã lưu
    loadSavedLanguage();

    // 4. Vẽ danh sách lớp ngay khi vào trang
    renderClassList();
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

// ==================================================
// 3. QUẢN LÝ CHUYỂN TRANG (Đã sửa lỗi biến mất nội dung)
// ==================================================

function initializePageSwitcher() {
    const allPageLinks = document.querySelectorAll('.sidebar a[data-target], .sidebar-logo-container a[data-target]');
    
    allPageLinks.forEach(link => {
        link.addEventListener('click', function(event) {
            event.preventDefault(); 
            const targetId = this.getAttribute('data-target');
            if (!targetId) return;

            // --- BƯỚC QUAN TRỌNG: XỬ LÝ LOGIC RIÊNG CHO DANH SÁCH LỚP ---
            
            // 1. Nếu người dùng click vào mục "Danh sách lớp"
            if (targetId === 'danh-sach-lop-content') {
                // Bắt buộc hiển thị lại lưới lớp học và ẩn chi tiết đi
                backToClassList(); 
            } 
            // 2. Nếu người dùng click vào mục KHÁC (không phải danh sách lớp)
            else {
                // Đảm bảo tắt view chi tiết để lần sau quay lại không bị lỗi
                const detailView = document.getElementById('class-detail-content');
                if (detailView) detailView.style.display = 'none';
            }

            // --- LOGIC CHUYỂN TRANG CƠ BẢN (Giữ nguyên) ---
            
            // 1. Ẩn trang hiện tại
            const currentActivePage = document.querySelector('.page-content.active');
            if (currentActivePage) currentActivePage.classList.remove('active');
            
            // 2. Hiện trang mới
            const newActivePage = document.getElementById(targetId);
            if (newActivePage) newActivePage.classList.add('active');

            // 3. Cập nhật active cho menu sidebar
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
                if (element.tagName === 'INPUT') element.placeholder = translation;
                else element.innerText = translation;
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
// 5. QUẢN LÝ DỮ LIỆU & DANH SÁCH LỚP (QUAN TRỌNG)
// ==================================================

// A. Dữ liệu các lớp học
const classListData = [
    { year: 1, name: "Introduction to Programming", code: "CS101", time: "08:00 - 10:00", room: "Room A101", status: "success" },
    { year: 2, name: "Data Structures & Algorithms", code: "CS202", time: "10:00 - 12:00", room: "Room B203", status: "warning" },
    { year: 3, name: "Database Management Systems", code: "CS305", time: "13:00 - 15:00", room: "Lab C301", status: "closed" },
    { year: 4, name: "Artificial Intelligence", code: "CS450", time: "15:00 - 17:00", room: "Room D109", status: "warning" },
    { year: 1, name: "Calculus I", code: "MATH101", time: "09:00 - 11:00", room: "Room E210", status: "success" },
    { year: 2, name: "Principles of Economics", code: "ECON201", time: "14:00 - 16:00", room: "Hall F01", status: "warning" }
];

// B. Dữ liệu sinh viên giả lập cho từng lớp
const studentsData = {
    "CS101": [
        { stt: 1, major: "ICT", id: "20020001", name: "Nguyễn Văn An", dob: "15/08/2002", gender: "Nam", cc: 9.5, mid: 8.0, final: 8.5, gpa: 8.5 },
        { stt: 2, major: "ICT", id: "20020002", name: "Trần Thị Bích", dob: "20/05/2002", gender: "Nữ", cc: 10.0, mid: 7.5, final: 9.0, gpa: 8.8 },
        { stt: 3, major: "ICT", id: "20020003", name: "Lê Hoàng Cường", dob: "01/01/2002", gender: "Nam", cc: 8.0, mid: 8.5, final: 7.0, gpa: 7.6 }
    ],
    "CS202": [
        { stt: 1, major: "DS", id: "20020010", name: "Mai Thị Lan", dob: "08/12/2002", gender: "Nữ", cc: 10.0, mid: 9.5, final: 9.5, gpa: 9.6 },
        { stt: 2, major: "DS", id: "20020011", name: "Dương Văn Minh", dob: "18/04/2002", gender: "Nam", cc: 9.0, mid: 8.0, final: 8.0, gpa: 8.2 }
    ]
    // Các lớp khác chưa có dữ liệu sẽ hiện bảng trống
};

// C. Hàm vẽ lưới danh sách lớp
function renderClassList() {
    const gridContainer = document.getElementById('class-grid');
    if (!gridContainer) return;

    gridContainer.innerHTML = ""; 

    classListData.forEach(classItem => {
        let statusIconHtml = '';
        if (classItem.status === 'success') statusIconHtml = '<i class="fa-solid fa-circle-check status-icon success"></i>';
        else if (classItem.status === 'warning') statusIconHtml = '<i class="fa-solid fa-circle-exclamation status-icon warning"></i>';
        else statusIconHtml = '<i class="fa-solid fa-circle-xmark status-icon error"></i>';

        // QUAN TRỌNG: Thêm onclick="viewClassDetail(...)" vào thẻ article
        const cardHtml = `
            <article class="class-card" onclick="viewClassDetail('${classItem.code}', '${classItem.name}')" style="cursor: pointer;">
                <div class="card-header-row">
                    <span class="year-tag year-${classItem.year}">Năm ${classItem.year}</span>
                    ${statusIconHtml}
                </div>
                <div class="card-body">
                    <h3 class="class-name">${classItem.name}</h3>
                    <div class="class-code">${classItem.code}</div>
                </div>
                <div class="class-details">
                    <div class="detail-item">
                        <i class="fa-regular fa-clock"></i>
                        <span>${classItem.time}</span>
                    </div>
                    <div class="detail-item">
                        <i class="fa-solid fa-location-dot"></i>
                        <span>${classItem.room}</span>
                    </div>
                </div>
            </article>
        `;
        gridContainer.innerHTML += cardHtml;
    });
}

// D. Hàm xem chi tiết lớp (Chuyển từ Lưới -> Bảng sinh viên)
function viewClassDetail(classCode, className) {
    // 1. Ẩn trang lưới lớp
    const listContent = document.getElementById('danh-sach-lop-content');
    if(listContent) listContent.style.display = 'none';
    
    // 2. Hiện trang chi tiết
    const detailContent = document.getElementById('class-detail-content');
    if(detailContent) detailContent.style.display = 'block';

    // 3. Cập nhật tiêu đề
    const title = document.getElementById('detail-class-name');
    if(title) title.innerText = `Danh sách sinh viên - ${classCode}: ${className}`;

    // 4. Lấy dữ liệu và vẽ bảng
    const students = studentsData[classCode] || []; 
    const tbody = document.getElementById('student-list-body');
    if(tbody) {
        tbody.innerHTML = "";

        if (students.length === 0) {
            tbody.innerHTML = '<tr><td colspan="11" style="text-align:center; padding: 20px;">Chưa có dữ liệu sinh viên cho lớp này.</td></tr>';
            return;
        }

        students.forEach(s => {
            const row = `
                <tr>
                    <td>${s.stt}</td>
                    <td>${s.major}</td>
                    <td><strong>${s.id}</strong></td>
                    <td style="font-weight: 600; color: #333;">${s.name}</td>
                    <td>${s.dob}</td>
                    <td>${s.gender}</td>
                    <td class="text-center">${s.cc}</td>
                    <td class="text-center">${s.mid}</td>
                    <td class="text-center">${s.final}</td>
                    <td class="text-center score-highlight">${s.gpa}</td>
                    <td></td>
                </tr>
            `;
            tbody.innerHTML += row;
        });
    }
}

// E. Hàm quay lại danh sách lớp
function backToClassList() {
    // Ẩn chi tiết
    const detailContent = document.getElementById('class-detail-content');
    if(detailContent) detailContent.style.display = 'none';
    
    // Hiện lại lưới lớp (chỉ khi đang ở tab danh sách lớp)
    // Kiểm tra xem tab hiện tại có phải là danh-sach-lop-content không, nếu đúng thì hiện lại
    const navItem = document.querySelector('.nav-item a[data-target="danh-sach-lop-content"]');
    if (navItem && navItem.closest('li').classList.contains('active')) {
        const listContent = document.getElementById('danh-sach-lop-content');
        if(listContent) listContent.style.display = 'block';
    }
}

// ==================================================
// 6. KHỞI CHẠY ỨNG DỤNG
// ==================================================
document.addEventListener("DOMContentLoaded", initializeUIForRole);