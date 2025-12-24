(() => {
    
    const i18n = (window.i18nData && window.i18nData.changePassword) || {
        fillAll: "Please fill in all fields",
        confirmMismatch: "Confirm password does not match",
        sessionExpired: "Session expired. Please log in again.",
        defaultError: "Password change failed",
        success: "Password changed successfully. Logging out...",
        systemError: "System error. Please try again later."
    };
    // -----------------------------------------

    let msgTimeoutId = null;
    
    const clearMessageAfterDelay = (delay = 4000) => {
        if (msgTimeoutId) clearTimeout(msgTimeoutId);

        msgTimeoutId = setTimeout(() => {
            const msg = document.getElementById("cpwMsg");
            if (msg) {
                msg.textContent = "";
                msg.className = "message";
            }
            msgTimeoutId = null;
        }, delay);
    };

    const showInline = (text, ok = false) => {
        const msg = document.getElementById("cpwMsg");
        if (!msg) return;

        msg.textContent = text;
        msg.className = ok ? "message success" : "message error";

        if (!ok) clearMessageAfterDelay();
    };
    
    const setupPasswordToggle = (inputId, toggleId) => {
        const input = document.getElementById(inputId);
        const toggle = document.getElementById(toggleId);

        if (!input || !toggle) return;

        toggle.addEventListener("click", () => {
            const isPassword = input.type === "password";
            input.type = isPassword ? "text" : "password";
            toggle.classList.toggle("fa-eye");
            toggle.classList.toggle("fa-eye-slash");
        });
    };

    document.addEventListener("DOMContentLoaded", () => {
        setupPasswordToggle("oldPassword", "toggleOldPassword");
        setupPasswordToggle("newPassword", "toggleNewPassword");
        setupPasswordToggle("confirmPassword", "toggleConfirmPassword");
    });

    const form = document.getElementById("changePwForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const fd = new FormData(form);
        const nowEmail = fd.get("nowEmail");
        const oldPassword = fd.get("oldPassword");
        const newPassword = fd.get("newPassword");
        const confirm = fd.get("confirm");

        
        if (!nowEmail || !oldPassword || !newPassword) {
            return showInline(i18n.fillAll);
        }

        
        if (newPassword !== confirm) {
            return showInline(i18n.confirmMismatch);
        }

        try {
            let res = await fetch("/auth/password", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ oldPassword, newPassword, nowEmail }),
            });

            if (res.status === 401) {
                const refresh = await fetch("/auth/refresh", { method: "POST" });
                
                if (!refresh.ok) {
                    if (typeof showToast === 'function') {
                         
                         showToast("error", i18n.sessionExpired);
                    }
                    return;
                }

                res = await fetch("/auth/password", {
                    method: "PUT",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ oldPassword, newPassword, nowEmail }),
                });
            }

            if (!res.ok) {
                const j = await res.json().catch(() => ({}));
                if (typeof showToast === 'function') {
                    
                    showToast("error", j.message || i18n.defaultError);
                }
                return;
            }

            if (typeof showToast === 'function') {
                
                showToast("success", i18n.success);
            }

            document.cookie = "access_token=; Path=/; Max-Age=0; SameSite=Strict";

            setTimeout(() => {
                window.location.href = "/auth/login";
            }, 4000);

        } catch (err) {
            console.error(err);
            if (typeof showToast === 'function') {
                
                showToast("error", i18n.systemError);
            }
        }
    });
})();