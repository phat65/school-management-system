// ==================================================
// FILE: public/js/role_layouts.js
// CHỨC NĂNG: Xử lý giao diện chung (Sidebar, Ngôn ngữ, Tabs)
// ==================================================

document.addEventListener('DOMContentLoaded', function() {
    console.log("✅ Role Layouts Loaded");
    
    // 1. Khởi tạo Sidebar
    initializeSidebar();
    
    // 2. Khởi tạo Chuyển trang (Tabs)
    initializePageNavigation();

    // 3. Khởi tạo Ngôn ngữ
    initializeLanguage();
});

// --- SIDEBAR ---
function initializeSidebar() {
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function() {
            document.body.classList.toggle('sidebar-collapsed');
        });
    }
}

// --- PAGE NAVIGATION (Chuyển giữa các div content) ---
function initializePageNavigation() {
    const navLinks = document.querySelectorAll('.sidebar a[data-target], .sidebar-logo-container a[data-target]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('data-target');
            if (!targetId) return;

            // Ẩn tất cả các trang
            document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active'));
            
            // Hiện trang được chọn
            const targetPage = document.getElementById(targetId);
            if (targetPage) targetPage.classList.add('active');

            // Cập nhật menu active
            document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
            const navItem = this.closest('.nav-item');
            if (navItem) navItem.classList.add('active');
        });
    });
}

// --- LANGUAGE SWITCHER (Đa ngôn ngữ) ---
async function initializeLanguage() {
    // Tải ngôn ngữ đã lưu
    const savedLang = localStorage.getItem('language') || 'vi';
    await changeLanguage(savedLang);

    // Sự kiện click nút cờ
    const trigger = document.getElementById('language-trigger');
    const dropdown = document.getElementById('language-dropdown-menu');

    if (trigger && dropdown) {
        trigger.addEventListener('click', (e) => {
            e.stopPropagation();
            dropdown.classList.toggle('active');
        });

        document.querySelectorAll('.dropdown-item').forEach(item => {
            item.addEventListener('click', (e) => {
                e.preventDefault();
                const lang = item.getAttribute('data-lang');
                changeLanguage(lang);
                dropdown.classList.remove('active');
            });
        });

        // Click ra ngoài thì đóng menu
        window.addEventListener('click', () => dropdown.classList.remove('active'));
    }
}

// Hàm tải và dịch ngôn ngữ
async function changeLanguage(lang) {
    try {
        const response = await fetch(`/lang/${lang}.json`); // Đảm bảo đường dẫn đúng
        if (!response.ok) throw new Error("Không tìm thấy file ngôn ngữ");
        
        const translations = await response.json();
        
        // Dịch text
        document.querySelectorAll('[data-i18n-key]').forEach(el => {
            const key = el.getAttribute('data-i18n-key');
            if (translations[key]) {
                if (el.tagName === 'INPUT') el.placeholder = translations[key];
                else el.innerText = translations[key];
            }
        });

        // Cập nhật hình ảnh cờ trên thanh header
        const currentFlag = document.getElementById('current-flag');
        const currentLang = document.getElementById('current-lang');
        if (currentFlag) {
            currentFlag.src = lang === 'vi' ? 'https://upload.wikimedia.org/wikipedia/commons/2/21/Flag_of_Vietnam.svg' : 'https://upload.wikimedia.org/wikipedia/commons/thumb/a/a5/Flag_of_the_United_Kingdom_%281-2%29.svg/1200px-Flag_of_the_United_Kingdom_%281-2%29.svg.png';
            if (currentLang) currentLang.innerText = lang === 'vi' ? 'VN' : 'EN';
        }

        localStorage.setItem('language', lang);
    } catch (error) {
        console.error("Lỗi ngôn ngữ:", error);
    }
}

// ==================================================
// XỬ LÝ GỬI KHIẾU NẠI (AJAX - KHÔNG TẢI LẠI TRANG)
// ==================================================

window.submitComplaint = async function(event) {
    event.preventDefault(); // 1. Ngăn trình duyệt tải lại trang

    const form = document.getElementById('complaint-form');
    const btn = document.getElementById('btn-submit-complaint');
    const originalText = btn.innerText;

    // Hiệu ứng đang gửi
    btn.innerText = "Đang gửi...";
    btn.disabled = true;

    // Lấy dữ liệu từ form
    const formData = {
        monHoc: document.getElementById('mon-hoc').value,
        maMonHoc: document.getElementById('ma-mon-hoc').value,
        noiDung: document.getElementById('noi-dung').value
    };

    try {
        // 2. Gửi ngầm lên Server
        const response = await fetch('/student/send-complaint', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(formData)
        });

        const result = await response.json();

        if (result.success) {
            // 3. Nếu thành công: Ẩn form, hiện lời cảm ơn
            form.style.display = 'none';
            document.getElementById('thank-you-message').style.display = 'block';
            form.reset(); // Xóa trắng form cho lần sau
        } else {
            alert("Lỗi: " + result.message);
        }

    } catch (error) {
        console.error(error);
        alert("Không thể kết nối đến Server!");
    } finally {
        // Trả lại nút bấm
        btn.innerText = originalText;
        btn.disabled = false;
    }
};

// Hàm quay lại form để gửi tiếp
window.resetComplaintForm = function() {
    document.getElementById('thank-you-message').style.display = 'none';
    document.getElementById('complaint-form').style.display = 'block';
}