document.addEventListener('DOMContentLoaded', function() {
    initializeSidebar();
    initializePageNavigation();
    initializeLanguage();
    // View for mobile web
    checkMobileView();
});

// --- I18N CONFIG ---
// Lấy từ điển từ Server, fallback sang tiếng Anh nếu chưa có
const i18n = window.i18nData || {
    sending: "Sending...",
    errorPrefix: "Error: ",
    errorConnection: "Cannot connect to Server!"
};

// --- SIDEBAR & PERSISTENCE ---
function initializeSidebar() {
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const body = document.body;
    const STORAGE_KEY = 'sidebar_state';

    // Restore state from LocalStorage on load
    const savedState = localStorage.getItem(STORAGE_KEY);
    if (savedState === 'collapsed') {
        body.classList.add('sidebar-collapsed');
    } else {
        body.classList.remove('sidebar-collapsed');
    }

    // Toggle and Save state
    if (toggleBtn) {
        toggleBtn.addEventListener('click', function() {
            body.classList.toggle('sidebar-collapsed');
            
            // Save current state to LocalStorage
            const isCollapsed = body.classList.contains('sidebar-collapsed');
            localStorage.setItem(STORAGE_KEY, isCollapsed ? 'collapsed' : 'expanded');
        });
    }
}

// --- ACTIVE NAV HIGHLIGHTING ---
function highlightActiveNav() {
    const currentPath = window.location.pathname;
    
    // Reset active state
    document.querySelectorAll('.nav-item').forEach(item => {
        item.classList.remove('active');
    });

    // Match current URL with nav links
    const navLinks = document.querySelectorAll('.nav-item a[href]');
    navLinks.forEach(link => {
        const href = link.getAttribute('href');
        if (href === currentPath || (href !== '/' && currentPath.startsWith(href))) {
            link.closest('.nav-item').classList.add('active');
        }
    });
}
highlightActiveNav();

// --- PAGE NAVIGATION (SPA Feel) ---
function initializePageNavigation() {
    const navLinks = document.querySelectorAll('.sidebar a[data-target], .sidebar-logo-container a[data-target]');
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            const targetId = this.getAttribute('data-target');
            if (targetId) {
                e.preventDefault();
                
                // Switch content
                document.querySelectorAll('.page-content').forEach(page => page.classList.remove('active'));
                const targetPage = document.getElementById(targetId);
                if (targetPage) targetPage.classList.add('active');
                
                // Update sidebar active state
                document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
                const navItem = this.closest('.nav-item');
                if (navItem) navItem.classList.add('active');

                // UX: Auto-close sidebar on mobile when a link is clicked
                if (window.innerWidth <= 768) {
                    document.body.classList.add('sidebar-collapsed');
                }
            }
        });
    });
}

// --- LANGUAGE SWITCHER ---
function initializeLanguage() {
    // Handle language selection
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

    // Handle dropdown toggle logic
    const langTrigger = document.getElementById('language-trigger'); 
    const langSwitcher = document.querySelector('.language-switcher'); 

    if (langTrigger && langSwitcher) {
        langTrigger.addEventListener('click', function(e) {
            e.stopPropagation();
            langSwitcher.classList.toggle('active');
        });

        // Close menu when clicking outside
        document.addEventListener('click', function(e) {
            if (!langSwitcher.contains(e.target)) {
                langSwitcher.classList.remove('active');
            }
        });
    }
}

// --- RESPONSIVE HANDLER ---
function checkMobileView() {
    // Force collapse on small screens
    if (window.innerWidth <= 768) {
        document.body.classList.add('sidebar-collapsed');
    }
}
window.addEventListener('resize', checkMobileView);

// --- SMOOTH TRANSITIONS ---
const pageLinks = document.querySelectorAll('.nav-item a[href]:not([href*="logout"])');
pageLinks.forEach(link => {
    link.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        // Add loading effect for actual page navigation
        if (href && href.startsWith('/') && !href.startsWith('//') && !this.hasAttribute('data-target')) {
            document.body.classList.add('page-loading');
        }
    });
});

// --- COMPLAINT FORM ---
window.submitComplaint = async function(event) {
    event.preventDefault();
    const form = document.getElementById('complaint-form');
    const btn = document.getElementById('btn-submit-complaint');
    const originalText = btn.innerText;
    
    // SỬA: Dùng text từ i18n
    btn.innerText = i18n.sending;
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
            // SỬA: Dùng text từ i18n
            alert(i18n.errorPrefix + result.message);
        }
    } catch (error) {
        console.error(error);
        // SỬA: Dùng text từ i18n
        alert(i18n.errorConnection);
    } finally {
        btn.innerText = originalText;
        btn.disabled = false;
    }
};

window.resetComplaintForm = function() {
    document.getElementById('thank-you-message').style.display = 'none';
    document.getElementById('complaint-form').style.display = 'block';
}