
const confirmI18n = (window.i18nData && window.i18nData.confirmModal) || {
    processing: 'Xử lý...',
    defaultDelete: 'Xóa',
    defaultTitle: 'Xác nhận'
};

let confirmCallback = null;


const confirmModalEl = document.getElementById('globalConfirmModal');
const titleEl = document.getElementById('globalConfirmTitle');
const msgEl = document.getElementById('globalConfirmMessage');
const okBtn = document.getElementById('globalConfirmOkBtn');
const cancelBtn = document.getElementById('globalConfirmCancelBtn');

function hideModal() {
    if (confirmModalEl) confirmModalEl.style.display = 'none';
    confirmCallback = null;
}

if (okBtn) {
    okBtn.addEventListener('click', async () => {
        if (confirmCallback) {
            const oldText = okBtn.innerHTML;

            okBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> ' + confirmI18n.processing;
            okBtn.disabled = true;

            try {
                await confirmCallback();
            } catch (error) {
                console.error(error);
            } finally {
                okBtn.innerHTML = oldText;
                okBtn.disabled = false;
                hideModal();
            }
        } else {
            hideModal();
        }
    });
}

if (cancelBtn) {
    cancelBtn.addEventListener('click', hideModal);
}

if (confirmModalEl) {
    window.addEventListener('click', (e) => {
        if (e.target === confirmModalEl) hideModal();
    });
}

export const ConfirmModal = {

    show: (message, onConfirm, confirmText = confirmI18n.defaultDelete, title = confirmI18n.defaultTitle) => {
        if (!confirmModalEl) {
            console.error('Confirm Modal HTML not found in DOM');
            return;
        }

        if (msgEl) msgEl.textContent = message;
        if (titleEl) titleEl.textContent = title;
        if (okBtn) {
            okBtn.textContent = confirmText;
            
            const dangerKeywords = ['Xóa', 'Delete', 'Đăng xuất', 'Log out', 'Huỷ', 'Cancel'];
            
            if (dangerKeywords.includes(confirmText)) {
                okBtn.className = 'btn-save btn-danger';
            } else {
                okBtn.className = 'btn-save';
            }
        }

        confirmCallback = onConfirm;
        confirmModalEl.style.display = 'flex';
    },

    hide: hideModal
};