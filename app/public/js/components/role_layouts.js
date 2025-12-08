// Client-side navigation for real URL routing
document.addEventListener('DOMContentLoaded', function() {
    // ========== SIDEBAR TOGGLE ==========
    const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
    
    if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', function() {
            document.body.classList.toggle('sidebar-collapsed');
        });
    }

    // ========== ACTIVE NAV ITEM HIGHLIGHTING ==========
    // Highlight active nav item based on current URL
    function highlightActiveNav() {
        const currentPath = window.location.pathname;
        
        // Remove active class from all nav items
        document.querySelectorAll('.nav-item').forEach(item => {
            item.classList.remove('active');
        });
        
        // Find and activate matching nav item
        const navLinks = document.querySelectorAll('.nav-item a[href]');
        navLinks.forEach(link => {
            const href = link.getAttribute('href');
            
            // Exact match or starts with (for sub-routes)
            if (href === currentPath || 
                (href !== '/' && currentPath.startsWith(href))) {
                link.closest('.nav-item').classList.add('active');
            }
        });
    }
    
    // Run on page load
    highlightActiveNav();

    // ========== HANDLE LOGOUT ==========
    const logoutLinks = document.querySelectorAll('a[href*="/logout"]');
    logoutLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            if (confirm('Bạn có chắc chắn muốn đăng xuất?')) {
                // Clear local storage
                localStorage.removeItem('authToken');
                sessionStorage.clear();
                
                // Redirect to logout endpoint
                window.location.href = '/auth/logout';
            }
        });
    });

    // ========== LANGUAGE SWITCHER ==========
    const langTrigger = document.getElementById('language-trigger');
    const langDropdown = document.getElementById('language-dropdown-menu');
    
    if (langTrigger && langDropdown) {
        langTrigger.addEventListener('click', function(e) {
            e.stopPropagation();
            langDropdown.classList.toggle('active');
        });

        document.addEventListener('click', function() {
            langDropdown.classList.remove('active');
        });
    }

    // ========== AUTO-COLLAPSE SIDEBAR ON MOBILE ==========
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
            
            // Only handle internal links
            if (href.startsWith('/') && !href.startsWith('//')) {
                e.preventDefault();
                
                // Add loading state
                document.body.classList.add('page-loading');
                
                // Navigate after short delay for smooth transition
                setTimeout(() => {
                    window.location.href = href;
                }, 150);
            }
        });
    });
});