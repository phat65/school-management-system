// ==================================================
// CẤU HÌNH CHUNG
// ==================================================
const API_URL = 'http://localhost:3000/api'; // Đảm bảo đúng Port Server

// Biến toàn cục
let currentTab = 'teacher';
let editingID = null;
let globalUsersList = [];

// ==================================================
// 1. KHỞI TẠO ỨNG DỤNG (CHẠY KHI LOAD TRANG)
// ==================================================
document.addEventListener("DOMContentLoaded", function() {
    console.log("🚀 Script.js Fullstack đã chạy!");
    
    // 1. Giao diện chung
    initializeSidebarToggle();
    initializeLanguageSwitcher();
    initializePageSwitcher();
    
    // 2. Tải ngôn ngữ
    loadSavedLanguage();

    // 3. Nếu đang ở trang Admin -> Tải danh sách tài khoản
    if (document.getElementById('account-table-body')) {
        renderAccountList();
    }

    // 4. Sự kiện đóng Modal khi click ra ngoài
    const modal = document.getElementById('user-modal');
    if (modal) {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) window.closeModal();
        });
    }
});

// ==================================================
// 2. LOGIC GIAO DIỆN CHUNG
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
            if (newPage) newPage.classList.add('active');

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
        const response = await fetch(`/lang/${lang}.json`);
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
        currentFlag.src = lang === 'vi' ? 'https://upload.wikimedia.org/wikipedia/commons/2/21/Flag_of_Vietnam.svg' : 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Flag_of_the_United_Kingdom_%281-2%29.svg/1200px-Flag_of_the_United_Kingdom_%281-2%29.svg.png';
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
// 3. LOGIC ADMIN (GẮN VÀO WINDOW)
// ==================================================

window.switchTab = function(tabName) {
    currentTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('onclick') && btn.getAttribute('onclick').includes(tabName)) {
            btn.classList.add('active');
        }
    });
    renderAccountList();
}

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
        if(document.getElementById('input-code')) document.getElementById('input-code').disabled = false;
    } else {
        editingID = id;
        if(title) title.innerText = "Cập nhật thông tin";
        if(document.getElementById('input-code')) document.getElementById('input-code').disabled = true;
        await fillFormWithExistingData(id);
    }
}

window.closeModal = function() {
    const modal = document.getElementById('user-modal');
    if(modal) modal.style.display = 'none';
}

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
            response = await fetch(`${API_URL}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
        } else {
            response = await fetch(`${API_URL}/users/${editingID}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
        }

        if (response.ok) {
            alert("Thành công!");
            window.closeModal();
            globalUsersList = []; 
            renderAccountList();
        } else {
            const err = await response.json();
            alert("Lỗi: " + JSON.stringify(err));
        }
    } catch (error) {
        console.error(error);
        alert("Lỗi kết nối Server!");
    }
}

window.deleteUser = async function(id) {
    if (!confirm("Xóa tài khoản này?")) return;
    try {
        const res = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
        if (res.ok) {
            alert("Đã xóa!");
            globalUsersList = [];
            renderAccountList();
        }
    } catch (e) { console.error(e); }
}

window.searchUser = function() {
    const keyword = document.getElementById('search-input').value.toLowerCase();
    renderAccountList(keyword);
}

// --- Helper Functions ---
async function fetchUsers() {
    try {
        const res = await fetch(`${API_URL}/users`);
        return await res.json();
    } catch (e) { return []; }
}

async function fillFormWithExistingData(id) {
    const users = globalUsersList.length ? globalUsersList : await fetchUsers();
    const user = users.find(u => u.id === id);
    if (user) {
        document.getElementById('input-name').value = user.name;
        document.getElementById('input-code').value = user.code;
        document.getElementById('input-email').value = user.email;
        document.getElementById('input-dept').value = user.dept;
        document.getElementById('input-dob').value = user.dob ? user.dob.split('T')[0] : '';
    }
}

async function renderAccountList(keyword = "") {
    const tbody = document.getElementById('account-table-body');
    if (!tbody) return;

    let users = globalUsersList.length && !keyword ? globalUsersList : await fetchUsers();
    if (!keyword) globalUsersList = users;

    const filtered = users.filter(u => {
        const roleMatch = u.role === currentTab;
        const searchMatch = !keyword || u.name.toLowerCase().includes(keyword) || u.code.toLowerCase().includes(keyword);
        return roleMatch && searchMatch;
    });

    tbody.innerHTML = filtered.map(u => `
        <tr style="border-bottom:1px solid #eee">
            <td style="padding:15px">${u.name}</td>
            <td>${u.code}</td>
            <td>${u.email}</td>
            <td>${u.dob ? u.dob.split('T')[0] : ''}</td>
            <td>${u.dept}</td>
            <td style="text-align:center">
                <button class="action-btn" style="color:blue" onclick="window.openModal('edit', ${u.id})"><i class="fa-solid fa-pen"></i></button>
                <button class="action-btn" style="color:red" onclick="window.deleteUser(${u.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        </tr>
    `).join('') || '<tr><td colspan="6" class="text-center p-3">Không có dữ liệu</td></tr>';
}

// ==================================================
// 4. LOGIC SINH VIÊN (KHIẾU NẠI - AJAX)
// ==================================================

window.submitComplaint = async function(event) {
    event.preventDefault(); // Ngăn tải lại trang

    const form = document.getElementById('complaint-form');
    const successMsg = document.getElementById('thank-you-message');
    const btn = document.querySelector('#complaint-form button[type="submit"]'); // Lấy nút submit
    
    // Hiệu ứng loading
    const originalText = btn ? btn.innerText : "Xác nhận";
    if (btn) {
        btn.innerText = "Đang gửi...";
        btn.disabled = true;
    }

    const formData = {
        monHoc: document.getElementById('mon-hoc').value,
        maMonHoc: document.getElementById('ma-mon-hoc').value,
        noiDung: document.getElementById('noi-dung').value
    };

    try {
        const response = await fetch('/student/send-complaint', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (result.success) {
            // Ẩn form, hiện lời cảm ơn
            if (form) form.style.display = 'none';
            if (successMsg) successMsg.style.display = 'block';
            if (form) form.reset();
        } else {
            alert("Lỗi: " + result.message);
        }

    } catch (error) {
        console.error("Lỗi kết nối:", error);
        alert("Không thể kết nối đến Server. Vui lòng thử lại sau.");
    } finally {
        // Khôi phục nút
        if (btn) {
            btn.innerText = originalText;
            btn.disabled = false;
        }
    }
};

window.resetComplaintForm = function() {
    const form = document.getElementById('complaint-form');
    const successMsg = document.getElementById('thank-you-message');

    if (successMsg) successMsg.style.display = 'none';
    if (form) form.style.display = 'block';
};