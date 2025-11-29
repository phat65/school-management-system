// Sidebar 
document.addEventListener('DOMContentLoaded', function() {
    // Sidebar Toggle
    const sidebarToggleBtn = document.getElementById('sidebar-toggle-btn');
    
    if (sidebarToggleBtn) {
        sidebarToggleBtn.addEventListener('click', function() {
            document.body.classList.toggle('sidebar-collapsed');
        });
    }

    // Page navigation
    const navLinks = document.querySelectorAll('[data-target]');
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            const targetId = this.getAttribute('data-target');
            
            // Hide all pages
            document.querySelectorAll('.page-content').forEach(page => {
                page.classList.remove('active');
            });
            
            // Remove active from all nav items
            document.querySelectorAll('.nav-item').forEach(item => {
                item.classList.remove('active');
            });
            
            // Show target page
            const targetPage = document.getElementById(targetId);
            if (targetPage) {
                targetPage.classList.add('active');
            }
            
            // Add active to current nav item
            const navItem = this.closest('.nav-item');
            if (navItem) {
                navItem.classList.add('active');
            }
        });
    });

    // Language switcher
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
});