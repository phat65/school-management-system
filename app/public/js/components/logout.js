import { ConfirmModal } from '/js/components/confirm-modal.js';

// [I18N CONFIG]
const i18n = (window.i18nData && window.i18nData.logout) || {
    confirmMessage: 'Bạn có chắc chắn muốn đăng xuất khỏi hệ thống?',
    btnLabel: 'Đăng xuất',
    modalTitle: 'Xác nhận Đăng xuất'
};

document.addEventListener('DOMContentLoaded', () => {
    const logoutLinks = document.querySelectorAll('a[href="/auth/logout"]');

    logoutLinks.forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.preventDefault();
            
            const logoutUrl = btn.getAttribute('href');

            ConfirmModal.show(
                i18n.confirmMessage, 
                async () => {
                    try {
                        localStorage.removeItem('authToken');
                        sessionStorage.clear();
                        
                        window.location.href = logoutUrl;
                    } catch (error) {
                        console.error('Logout error:', error);
                    }
                },
                i18n.btnLabel,      
                i18n.modalTitle     
            );
        });
    });
});