document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('toast-container');
    if (!container) return;

    // Constants
    const ANIMATION_DELAY = 50;
    const FADE_OUT_DURATION = 300;
    const DEFAULT_TTL = 3000;

    // Helper function to create and show toast
    const createToast = (type, message, ttl = DEFAULT_TTL) => {
        const el = document.createElement('div');
        el.className = `toast toast-${type}`;
        el.textContent = message;
        container.appendChild(el);

        requestAnimationFrame(() => {
            setTimeout(() => el.classList.add('show'), ANIMATION_DELAY);
        });

        // Auto remove sau TTL
        const timeoutId = setTimeout(() => {
            el.classList.remove('show');
            setTimeout(() => el.remove(), FADE_OUT_DURATION);
        }, ttl);

        // Enable click toast to close
        el.addEventListener('click', () => {
            clearTimeout(timeoutId);
            el.classList.remove('show');
            setTimeout(() => el.remove(), FADE_OUT_DURATION);
        });

        return el;
    };
    
    if (window.__TOASTS__?.length) {
        window.__TOASTS__.forEach(({ type, message }) => {
            createToast(type, message);
        });
        delete window.__TOASTS__;
    }

    // Expose global function
    window.showToast = (type, message, ttl) => {
        // Validate type (optional)
        const validTypes = ['success', 'error', 'warning', 'info'];
        const toastType = validTypes.includes(type) ? type : 'info';
        
        return createToast(toastType, message, ttl);
    };
});