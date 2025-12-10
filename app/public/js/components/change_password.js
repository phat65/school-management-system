(() => {
    let msgTimeoutId = null; 
    const clearMessageAfterDelay = (delay = 5000) => {
        if (msgTimeoutId) {
            clearTimeout(msgTimeoutId);
        }
        msgTimeoutId = setTimeout(() => {
            const msg = document.getElementById("cpwMsg");
            if (msg) {
                msg.textContent = "";
                msg.className = "message"; 
            }
            msgTimeoutId = null; 
        }, delay);
    };
    const form = document.getElementById("changePwForm");
    const msg = document.getElementById("cpwMsg");
    
    const setupPasswordToggle = (inputId, toggleId) => {
        const input = document.getElementById(inputId);
        const toggle = document.getElementById(toggleId);

        if (input && toggle) {
            toggle.addEventListener("click", function () {
                const isPass = input.type === "password";
                input.type = isPass ? "text" : "password";
                
                this.classList.toggle("fa-eye");
                this.classList.toggle("fa-eye-slash");
            });
        }
    };
    document.addEventListener("DOMContentLoaded", () => {
        setupPasswordToggle("oldPassword", "toggleOldPassword");
        setupPasswordToggle("newPassword", "toggleNewPassword");
        setupPasswordToggle("confirmPassword", "toggleConfirmPassword");
    });
    

    // const show = (text, ok = false) => {
    //     msg.textContent = text;
    //     msg.className = ok ? "ms-3 text-success" : "ms-3 text-danger";
    // };
    const show = (text, ok = false) => {
        msg.textContent = text;
        msg.className = ok 
            ? "message success" 
            : "message error"; 

        if (!ok) {
            clearMessageAfterDelay(4000); 
        } else {
            if (msgTimeoutId) {
                clearTimeout(msgTimeoutId);
                msgTimeoutId = null;
            }
        }
    };

    form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const fd = new FormData(form);
        const nowEmail = fd.get("nowEmail");
        const oldPassword = fd.get("oldPassword");
        const newPassword = fd.get("newPassword");
        const confirm = fd.get("confirm");

        if (newPassword !== confirm) return show("password not match");

        try {
        // Call the API to change your password.
        const res = await fetch("/auth/password", {
            method: "PUT",
            headers: { "Content-Type": "application/json" }, // access_token taken from httpOnly cookie
            body: JSON.stringify({ oldPassword, newPassword, nowEmail }),
        });
        if (res.status === 401) {
            // token expired -> try refresh one time
            const r = await fetch("/auth/refresh", { method: "POST" });
            if (!r.ok)
            return show("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
            // done refresh -> call again 
            const retry = await fetch("/auth/password", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ oldPassword, newPassword, nowEmail }),
            });
            if (!retry.ok) {
            const j = await retry.json().catch(() => ({}));
            return show(j.error || "Đổi mật khẩu thất bại");
            }
        } else if (!res.ok) {
            const j = await res.json().catch(() => ({}));
            return show(j.error || "Đổi mật khẩu thất bại");
        }

        show("Đổi mật khẩu thành công. Đang đăng xuất...", true);

        // API of yours after clear refresh_token;  so I proactively deleted the access_token on the client side:
        document.cookie = "access_token=; Path=/; Max-Age=0; SameSite=Strict";

        // redirect to login after 1.2s
        setTimeout(() => {
            window.location.href = "/auth/login";
        }, 1200);
        } catch (err) {
        console.error(err);
        show("Lỗi hệ thống. Thử lại sau.");
        }
    });
})();
