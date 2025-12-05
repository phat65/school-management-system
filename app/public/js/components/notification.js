(function() {
    class NotificationSystem {
        constructor() {
            this.container = null;
            this.defaultDuration = 3000;
        }

        init() {
            if (this.container) return;
            
            if (!document.querySelector('.notification-container')) {
                this.container = document.createElement('div');
                this.container.className = 'notification-container';
                document.body.appendChild(this.container);
            } else {
                this.container = document.querySelector('.notification-container');
            }
        }

        show({ type = 'info', title = '', message = '', duration = this.defaultDuration }) {
            this.init();
            
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.innerHTML = `
                <div class="notification-icon">${this.getIcon(type)}</div>
                <div class="notification-content">
                    ${title ? `<div class="notification-title">${this.escapeHtml(title)}</div>` : ''}
                    <div class="notification-message">${this.escapeHtml(message)}</div>
                </div>
                <button class="notification-close" aria-label="Đóng">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <line x1="18" y1="6" x2="6" y2="18"></line>
                        <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                </button>
            `;

            // Event close
            notification.querySelector('.notification-close').addEventListener('click', () => {
                this.hide(notification);
            });

            this.container.appendChild(notification);

            if (duration > 0) {
                setTimeout(() => this.hide(notification), duration);
            }

            return notification;
        }

        getIcon(type) {
            const icons = {
                success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>',
                error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>',
                warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>',
                info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/></svg>'
            };
            return icons[type] || icons.info;
        }

        escapeHtml(text) {
            const div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        }

        hide(notification) {
            if (!notification || !notification.parentNode) return;
            notification.classList.add('hiding');
            setTimeout(() => notification.remove(), 300);
        }

        // Methods
        success(message, title = 'Thành công') {
            return this.show({ type: 'success', title, message });
        }

        error(message, title = 'Lỗi') {
            return this.show({ type: 'error', title, message });
        }

        warning(message, title = 'Cảnh báo') {
            return this.show({ type: 'warning', title, message });
        }

        info(message, title = 'Thông tin') {
            return this.show({ type: 'info', title, message });
        }

        // Handle flash messages from server
        handleFlashMessages() {
            const container = document.getElementById('flash-messages');
            if (!container) return;

            container.querySelectorAll('.flash-message').forEach(msg => {
                const type = msg.dataset.type || 'info';
                const title = msg.dataset.title || '';
                const message = msg.textContent.trim();
                if (message) this.show({ type, title, message });
            });

            container.remove();
        }

        // Helper for fetch API
        async fetch(url, options = {}) {
            try {
                const token = (window.__APP__ && window.__APP__.jwt) || localStorage.getItem('jwt') || null;
                const headers = {
                    ...options.headers
                };
                if (options.body && !headers['Content-Type']) {
                    headers['Content-Type'] = 'application/json';
                }
                if (token) {
                    headers['Authorization'] = `Bearer ${token}`;
                }

                const response = await fetch(url, {
                    credentials: options.credentials || 'same-origin',
                    ...options,
                    headers
                });

                let data = null;
                try { data = await response.json(); } catch (e) { data = null; }

                if (!response.ok) {
                    this.error((data && data.message) || 'Đã xảy ra lỗi');
                    return { success: false, data, status: response.status };
                }

                if (data && data.message) {
                    this.success(data.message);
                }

                return { success: true, data, status: response.status };
            } catch (error) {
                this.error('Không thể kết nối đến server');
                return { success: false, error, status: 0 };
            }
        }
    }

    // Global instance
    window.Toast = new NotificationSystem();

    document.addEventListener('DOMContentLoaded', () => {
        window.Toast.handleFlashMessages();
    });
})();