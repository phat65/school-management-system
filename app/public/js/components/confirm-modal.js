let confirmCallback = null;

const confirmModalEl = document.getElementById('globalConfirmModal');
const titleEl = document.getElementById('globalConfirmTitle');
const msgEl = document.getElementById('globalConfirmMessage');
const okBtn = document.getElementById('globalConfirmOkBtn');
const cancelBtn = document.getElementById('globalConfirmCancelBtn');


const DICT = {
    vi: {
        processing: 'Đang xử lý...',
        title: 'Xác nhận',
        cancel: 'Hủy',
        save: 'Lưu',
        delete: 'Xóa',
        ok: 'Đồng ý'
    },
    en: {
        processing: 'Processing...',
        title: 'Confirmation',
        cancel: 'Cancel',
        save: 'Save',
        delete: 'Delete',
        ok: 'OK'
    }
};


function getCurrentLang() {

    if (window.i18nData && window.i18nData.confirmModal) {
        const serverCancel = window.i18nData.confirmModal.defaultCancel;
        if (serverCancel && serverCancel.trim() === 'Hủy') return 'vi';
        
        const serverTitle = window.i18nData.confirmModal.defaultTitle;
        if (serverTitle && serverTitle.trim() === 'Xác nhận') return 'vi';
    }


    const htmlLang = document.documentElement.lang || 'en';
    return htmlLang.includes('vi') ? 'vi' : 'en';
}

function hideModal() {
    if (confirmModalEl) confirmModalEl.style.display = 'none';
    confirmCallback = null;
}

if (okBtn) {
    okBtn.addEventListener('click', async () => {
        if (confirmCallback) {
            const oldText = okBtn.innerHTML;
            const lang = getCurrentLang();
            
            okBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${DICT[lang].processing}`;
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

if (cancelBtn) cancelBtn.addEventListener('click', hideModal);

if (confirmModalEl) {
    window.addEventListener('click', (e) => {
        if (e.target === confirmModalEl) hideModal();
    });
}

export const ConfirmModal = {
    show: (message, onConfirm, confirmText = null, title = null, showOkBtn = true) => {
        if (!confirmModalEl) return;


        const lang = getCurrentLang();
        const Dict = DICT[lang];


        if (titleEl) titleEl.textContent = title || Dict.title;


        if (cancelBtn) cancelBtn.textContent = Dict.cancel;


        let finalConfirm = confirmText;
        
        if (!finalConfirm) {
            finalConfirm = Dict.save; 
        } else {

            const lower = finalConfirm.toLowerCase();
            if (['save', 'lưu', 'luu'].some(k => lower.includes(k))) finalConfirm = Dict.save;
            else if (['delete', 'xóa', 'xoa', 'remove'].some(k => lower.includes(k))) finalConfirm = Dict.delete;
            else if (['ok', 'đồng ý', 'confirm'].some(k => lower.includes(k))) finalConfirm = Dict.ok;
        }

        if (okBtn) {
            okBtn.style.display = showOkBtn ? 'block' : 'none';
            okBtn.textContent = finalConfirm;
            const dangerKeywords = ['delete', 'xóa', 'hủy', 'remove'];
            if (dangerKeywords.some(k => finalConfirm.toLowerCase().includes(k))) {
                okBtn.className = 'btn-save btn-danger';
            } else {
                okBtn.className = 'btn-save';
            }
        }

        if (msgEl) msgEl.innerHTML = message;
        confirmCallback = onConfirm;
        confirmModalEl.style.display = 'flex';
    },
    hide: hideModal
};

window.ConfirmModal = ConfirmModal;