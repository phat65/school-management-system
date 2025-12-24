document.addEventListener('DOMContentLoaded', function() {
    initializeSidebar();
    initializePageNavigation();
    initializeLanguage();
    checkMobileView();

    
    const i18n = window.i18nData || {
        sending: "Sending...",
        errorPrefix: "Error: ",
        errorConnection: "Cannot connect to Server!"
    };

    
    window.submitComplaint = async function(event) {
        event.preventDefault();
        const form = document.getElementById('complaint-form');
        const btn = document.getElementById('btn-submit-complaint');
        const originalText = btn.innerText;
        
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
                alert(i18n.errorPrefix + result.message);
            }
        } catch (error) {
            console.error(error);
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
});

// --- SIDEBAR & PERSISTENCE ---
function initializeSidebar() {
    const toggleBtn = document.getElementById('sidebar-toggle-btn');
    const body = document.body;
    const STORAGE_KEY = 'sidebar_state';

    const savedState = localStorage.getItem(STORAGE_KEY);
    if (savedState === 'collapsed') {
        body.classList.add('sidebar-collapsed');
    } else {
        body.classList.remove('sidebar-collapsed');
    }

    if (toggleBtn) {
        toggleBtn.addEventListener('click', function() {
            body.classList.toggle('sidebar-collapsed');
            const isCollapsed = body.classList.contains('sidebar-collapsed');
            localStorage.setItem(STORAGE_KEY, isCollapsed ? 'collapsed' : 'expanded');
        });
    }
}

// --- ACTIVE NAV HIGHLIGHTING ---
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

// --- PAGE NAVIGATION ---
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
                
                document.querySelectorAll('.nav-item').forEach(item => item.classList.remove('active'));
                const navItem = this.closest('.nav-item');
                if (navItem) navItem.classList.add('active');

                if (window.innerWidth <= 768) {
                    document.body.classList.add('sidebar-collapsed');
                }
            }
        });
    });
}

// --- LANGUAGE SWITCHER ---
function initializeLanguage() {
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

    const langTrigger = document.getElementById('language-trigger'); 
    const langSwitcher = document.querySelector('.language-switcher'); 

    if (langTrigger && langSwitcher) {
        langTrigger.addEventListener('click', function(e) {
            e.stopPropagation();
            langSwitcher.classList.toggle('active');
        });
        document.addEventListener('click', function(e) {
            if (!langSwitcher.contains(e.target)) {
                langSwitcher.classList.remove('active');
            }
        });
    }
}

// --- RESPONSIVE HANDLER ---
function checkMobileView() {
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
        if (href && href.startsWith('/') && !href.startsWith('//') && !this.hasAttribute('data-target')) {
            document.body.classList.add('page-loading');
        }
    });
});