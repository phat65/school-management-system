

document.addEventListener('DOMContentLoaded', function() {
    console.log("✅ Role Layouts Loaded");
    

    initializeSidebar();

    initializePageNavigation();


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

// ========== ACTIVE NAV ITEM HIGHLIGHTING ==========
function highlightActiveNav() {
    const currentPath = window.location.pathname;
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });
    const navLinks = document.querySelectorAll('.nav-item a[href]');
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPath || (href !== '/' && currentPath.startsWith(href))) {
            link.closest('.nav-item').classList.add('active');
        }
    });
}
highlightActiveNav();

// ========== HANDLE LOGOUT ==========
const logoutLinks = document.querySelectorAll('a[href*="/logout"]');
logoutLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        e.preventDefault();
        if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
            localStorage.removeItem('authToken');
            sessionStorage.clear();
            window.location.href = '/auth/logout';
        }
    });
});

// --- PAGE NAVIGATION  ---
function initializePageNavigation() {
    const navLinks = document.querySelectorAll('.sidebar a[data-target], .sidebar-logo-container a[data-target]');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            
            const targetId = this.getAttribute('data-target');
            if (targetId) {
                e.preventDefault();
                document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active'));
                const targetPage = document.getElementById(targetId);
                if (targetPage) targetPage.classList.add('active');
                
                // Update active state in sidebar
                document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
                const navItem = this.closest('.nav-item');
                if (navItem) navItem.classList.add('active');
            }
        });
    });
}

// --- LANGUAGE SWITCHER ---
function initializeLanguage() {
    // 1. Xử lý sự kiện click vào từng ngôn ngữ để chuyển trang (Code cũ của bạn)
    const langLinks = document.querySelectorAll('.language-dropdown .dropdown-item[data-lang]');
    langLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault(); 
            const selectedLang = this.getAttribute('data-lang');
            if (selectedLang) {
                window.location.href = '/lang/' + selectedLang;
            }
        });
    });

    // 2. PHẦN MỚI THÊM: Xử lý sự kiện click vào biểu tượng để MỞ/ĐÓNG menu
    const langTrigger = document.getElementById('language-trigger'); [cite_start]// Nút lá cờ [cite: 179]
    const langSwitcher = document.querySelector('.language-switcher'); [cite_start]// Container bao ngoài [cite: 179]

    if (langTrigger && langSwitcher) {
        // Khi click vào nút lá cờ -> Bật/Tắt class 'active' cho container
        langTrigger.addEventListener('click', function(e) {
            e.stopPropagation(); // Ngăn chặn sự kiện click lan ra ngoài
            langSwitcher.classList.toggle('active');
        });

        // Khi click bất kỳ đâu bên ngoài -> Đóng menu
        document.addEventListener('click', function(e) {
            if (!langSwitcher.contains(e.target)) {
                langSwitcher.classList.remove('active');
            }
        });
    }
}

// ==================================================
// AUTO-COLLAPSE SIDEBAR ON MOBILE
// ==================================================
function checkMobileView() {
    if (window.innerWidth <= 768) {
        document.body.classList.add('sidebar-collapsed');
    }
}
checkMobileView();
window.addEventListener('resize', checkMobileView);

// ========== SMOOTH PAGE TRANSITIONS (Optional) ==========
const pageLinks = document.querySelectorAll('.nav-item a[href]:not([href*="logout"])');
pageLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        const href = this.getAttribute('href');

        if (href && href.startsWith('/') && !href.startsWith('//') && !this.hasAttribute('data-target')) {
            
            document.body.classList.add('page-loading');
        }
    });
});


window.submitComplaint = async function(event) {
    event.preventDefault();
    const form = document.getElementById('complaint-form');
    const btn = document.getElementById('btn-submit-complaint');
    const originalText = btn.innerText;
    btn.innerText = "Đang gửi...";
    btn.disabled = true;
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
            form.style.display = 'none';
            document.getElementById('thank-you-message').style.display = 'block';
            form.reset();
        } else {
            alert("Lỗi: " + result.message);
        }
    } catch (error) {
        console.error(error);
        alert("Không thể kết nối đến Server!");
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
};

window.resetComplaintForm = function() {
    document.getElementById('thank-you-message').style.display = 'none';
    document.getElementById('complaint-form').style.display = 'block';
}