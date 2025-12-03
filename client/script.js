// ==================================================
// CẤU HÌNH CHUNG
// ==================================================
const API_URL = 'http://localhost:3001/api'; // Đảm bảo đúng PORT của server (3000 hoặc 3001)

// Biến toàn cục cho trang Quản lý tài khoản
let currentTab = 'teacher'; // Mặc định xem giảng viên
let editingID = null;       // Biến để biết đang Thêm hay Sửa
let globalUsersList = [];   // Lưu cache danh sách user

// ==================================================
// 1. QUẢN LÝ VAI TRÒ (LOGIN)
// ==================================================

function loginAs(role) {
    console.log("Đăng nhập với vai trò:", role);
    localStorage.setItem('userRole', role);
    location.reload();
}

function initializeUIForRole() {
    const currentRole = localStorage.getItem('userRole') || 'admin';
    document.body.className = currentRole;
    
    initializePageSwitcher();
    initializeLanguageSwitcher(); 
    initializeSidebarToggle(); 
    loadSavedLanguage();

    // Tự động tải danh sách tài khoản nếu đang ở trang Admin
    if (document.getElementById('account-table-body')) {
        renderAccountList();
    }
}

// ==================================================
// 2. CÁC HÀM GIAO DIỆN (GẮN VÀO WINDOW ĐỂ HTML GỌI ĐƯỢC)
// ==================================================

// --- Chuyển Tab (Admin/Giảng viên/Sinh viên) ---
window.switchTab = function(tabName) {
    currentTab = tabName;
    
    // Update UI nút Tab
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        // Kiểm tra text hoặc onclick để active đúng nút
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabName)) {
            btn.classList.add('active');
        }
    });

    renderAccountList(); // Vẽ lại bảng
}

// --- Mở Modal (Thêm/Sửa) ---
window.openModal = async function(mode, id = null) {
    const modal = document.getElementById('user-modal');
    const title = document.getElementById('modal-title');
    const form = document.getElementById('user-form');

    if (!modal) return;
    modal.style.display = 'flex';

    if (mode === 'add') {
        editingID = null;
        if(title) title.innerText = "Thêm tài khoản mới";
        if(form) form.reset();
        const codeInput = document.getElementById('input-code');
        if(codeInput) codeInput.disabled = false;
    } else {
        editingID = id;
        if(title) title.innerText = "Cập nhật thông tin";
        const codeInput = document.getElementById('input-code');
        if(codeInput) codeInput.disabled = true;
        
        // Điền dữ liệu cũ
        await fillFormWithExistingData(id);
    }
}

// --- Đóng Modal ---
window.closeModal = function() {
    const modal = document.getElementById('user-modal');
    if(modal) modal.style.display = 'none';
}

// --- Tìm kiếm ---
window.searchUser = function() {
    const keyword = document.getElementById('search-input').value.toLowerCase();
    renderAccountList(keyword);
}

// --- Lưu dữ liệu (Submit Form) ---
window.saveUser = async function(event) {
    event.preventDefault();

    const userData = {
        name: document.getElementById('input-name').value,
        code: document.getElementById('input-code').value,
        email: document.getElementById('input-email').value,
        dept: document.getElementById('input-dept').value,
        dob: document.getElementById('input-dob').value,
        role: currentTab,
        status: 'active'
    };

    try {
        let response;
        if (editingID === null) {
            // THÊM MỚI
            response = await fetch(`${API_URL}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
        } else {
            // CẬP NHẬT
            response = await fetch(`${API_URL}/users/${editingID}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
        }

        const result = await response.json();
        if (response.ok) {
            alert("Thành công!");
            window.closeModal();
            // Xóa cache và tải lại dữ liệu mới nhất
            globalUsersList = []; 
            renderAccountList();
        } else {
            alert("Lỗi: " + (result.error || "Có lỗi xảy ra"));
        }
    } catch (error) {
        console.error("Lỗi kết nối:", error);
        alert("Không thể kết nối Server.");
    }
}

// --- Xóa dữ liệu ---
window.deleteUser = async function(id) {
    if (!confirm("Bạn có chắc chắn muốn xóa tài khoản này vĩnh viễn?")) return;

    try {
        const response = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
        if (response.ok) {
            alert("Đã xóa thành công!");
            globalUsersList = []; // Xóa cache
            renderAccountList();
        } else {
            alert("Lỗi khi xóa.");
        }
    } catch (error) {
        console.error(error);
    }
}

// ==================================================
// 3. CÁC HÀM XỬ LÝ LOGIC (INTERNAL)
// ==================================================

// Lấy dữ liệu từ Server
async function fetchUsers() {
    try {
        const response = await fetch(`${API_URL}/users`);
        if (!response.ok) throw new Error('Lỗi server');
        const data = await response.json();
        globalUsersList = data; // Lưu vào biến toàn cục
        return data;
    } catch (error) {
        console.error("Lỗi fetch:", error);
        return [];
    }
}

// Điền dữ liệu vào form khi sửa
async function fillFormWithExistingData(id) {
    // Đảm bảo có dữ liệu mới nhất
    let users = globalUsersList.length > 0 ? globalUsersList : await fetchUsers();
    const user = users.find(u => u.id === id);
    
    if (user) {
        document.getElementById('input-name').value = user.name;
        document.getElementById('input-code').value = user.code;
        document.getElementById('input-email').value = user.email;
        document.getElementById('input-dept').value = user.dept;
        document.getElementById('input-dob').value = user.dob ? user.dob.split('T')[0] : '';
    }
}

// Vẽ bảng (Render)
async function renderAccountList(searchKeyword = "") {
    const tbody = document.getElementById('account-table-body');
    const thead = document.querySelector('#account-table thead');
    if (!tbody) return;

    // Header động
    let idLabel = "Mã ID";
    if (currentTab === 'teacher') idLabel = "Mã Giảng viên";
    else if (currentTab === 'student') idLabel = "Mã Sinh viên";
    else idLabel = "Mã Admin";

    thead.innerHTML = `
        <tr>
            <th style="text-align:left; padding-left:20px;">Tên</th>
            <th>${idLabel}</th>
            <th>Email</th>
            <th>Ngày sinh</th>
            <th>Khoa/Phòng</th>
            <th style="text-align:center;">Hành động</th>
        </tr>
    `;

    // Nếu chưa có dữ liệu thì fetch mới, nếu đang tìm kiếm thì dùng biến toàn cục
    let users = globalUsersList.length > 0 && !searchKeyword ? globalUsersList : await fetchUsers();

    // Lọc dữ liệu: Theo Tab + Theo Từ khóa tìm kiếm
    const filteredUsers = users.filter(u => {
        const matchRole = u.role === currentTab;
        let matchSearch = true;
        if (searchKeyword) {
            matchSearch = u.name.toLowerCase().includes(searchKeyword) || 
                          u.code.toLowerCase().includes(searchKeyword) ||
                          (u.email && u.email.toLowerCase().includes(searchKeyword));
        }
        return matchRole && matchSearch;
    });

    if (filteredUsers.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px; color:#777;">Không có dữ liệu hiển thị.</td></tr>';
        return;
    }

    let html = "";
    filteredUsers.forEach(item => {
        const dobDisplay = item.dob ? item.dob.split('T')[0] : '';
        html += `
            <tr style="border-bottom: 1px solid #f0f0f0;">
                <td style="padding:15px 20px; font-weight:600; color:#333;">${item.name}</td>
                <td>${item.code}</td>
                <td>${item.email}</td>
                <td>${dobDisplay}</td>
                <td>${item.dept}</td>
                <td style="text-align:center;">
                    <button class="action-btn btn-edit" onclick="window.openModal('edit', ${item.id})">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="action-btn btn-delete" onclick="window.deleteUser(${item.id})">
                        <i class="fa-solid fa-trash-can"></i>
                    </button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}

// ==================================================
// 4. CÁC HÀM UI KHÁC (SIDEBAR, LANG)
// ==================================================

function initializeSidebarToggle() {
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            document.body.classList.toggle('sidebar-collapsed');
        });
    }
}

function initializePageSwitcher() {
    const allPageLinks = document.querySelectorAll('.sidebar a[data-target], .sidebar-logo-container a[data-target]');
    allPageLinks.forEach(link => {
        link.addEventListener('click', function(event) {
            event.preventDefault(); 
            const targetId = this.getAttribute('data-target');
            if (!targetId) return;

            const currentActivePage = document.querySelector('.page-content.active');
            if (currentActivePage) currentActivePage.classList.remove('active');
            const newPage = document.getElementById(targetId);
            if(newPage) newPage.classList.add('active');

            const currentActiveNavItem = document.querySelector('.nav-item.active');
            if (currentActiveNavItem) currentActiveNavItem.classList.remove('active');
            
            const newMatchingNavItem = document.querySelector(`.nav-list a[data-target="${targetId}"]`);
            if (newMatchingNavItem) newMatchingNavItem.closest('li').classList.add('active');
        });
    });
}

// --- Đa Ngôn Ngữ ---
async function changeLanguage(lang) {
    try {
        const response = await fetch(`lang/${lang}.json`);
        if (!response.ok) throw new Error("Không tìm thấy file ngôn ngữ");
        
        const translations = await response.json();
        document.querySelectorAll('[data-i18n-key]').forEach(element => {
            const key = element.getAttribute('data-i18n-key');
            if (translations[key]) {
                if (element.tagName === 'INPUT') element.placeholder = translations[key];
                else element.innerText = translations[key];
            }
        });
        localStorage.setItem('language', lang);
        updateLanguageSwitcherVisuals(lang);
    } catch (error) {
        console.error("Lỗi ngôn ngữ:", error);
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
        currentFlag.src = lang === 'vi' ? 'images/OIP.webp' : 'images/OIP.webp'; 
        currentLang.innerText = lang === 'vi' ? 'VN' : 'EN';
    }
}

function initializeLanguageSwitcher() {
    const trigger = document.getElementById('language-trigger');
    const dropdownMenu = document.getElementById('language-dropdown-menu');
    if (!trigger) return;

    trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        dropdownMenu.classList.toggle('active');
    });

    document.querySelectorAll('.dropdown-item').forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            changeLanguage(item.getAttribute('data-lang'));
            dropdownMenu.classList.remove('active');
        });
    });

    window.addEventListener('click', () => dropdownMenu.classList.remove('active'));
}

// ==================================================
// 5. KHỞI CHẠY
// ==================================================
document.addEventListener("DOMContentLoaded", function() {
    initializeUIForRole();

    // --- [MỚI] XỬ LÝ CLICK RA NGOÀI MODAL ---
    const modal = document.getElementById('user-modal');
    
    if (modal) {
        modal.addEventListener('click', function(event) {
        
            if (event.target === modal) {
                window.closeModal();
            }
        });
    }
});