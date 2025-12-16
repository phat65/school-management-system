// (() => {
//     let msgTimeoutId = null; 
//     const clearMessageAfterDelay = (delay = 5000) => {
//         if (msgTimeoutId) {
//             clearTimeout(msgTimeoutId);
//         }
//         msgTimeoutId = setTimeout(() => {
//             const msg = document.getElementById("cpwMsg");
//             if (msg) {
//                 msg.textContent = "";
//                 msg.className = "message"; 
//             }
//             msgTimeoutId = null; 
//         }, delay);
//     };
//     const form = document.getElementById("changePwForm");
//     const msg = document.getElementById("cpwMsg");
    
//     const setupPasswordToggle = (inputId, toggleId) => {
//         const input = document.getElementById(inputId);
//         const toggle = document.getElementById(toggleId);

//         if (input && toggle) {
//             toggle.addEventListener("click", function () {
//                 const isPass = input.type === "password";
//                 input.type = isPass ? "text" : "password";
                
//                 this.classList.toggle("fa-eye");
//                 this.classList.toggle("fa-eye-slash");
//             });
//         }
//     };
//     document.addEventListener("DOMContentLoaded", () => {
//         setupPasswordToggle("oldPassword", "toggleOldPassword");
//         setupPasswordToggle("newPassword", "toggleNewPassword");
//         setupPasswordToggle("confirmPassword", "toggleConfirmPassword");
//     });
    

//     // const show = (text, ok = false) => {
//     //     msg.textContent = text;
//     //     msg.className = ok ? "ms-3 text-success" : "ms-3 text-danger";
//     // };
//     const show = (text, ok = false) => {
//         msg.textContent = text;
//         msg.className = ok 
//             ? "message success" 
//             : "message error"; 

//         if (!ok) {
//             clearMessageAfterDelay(4000); 
//         } else {
//             if (msgTimeoutId) {
//                 clearTimeout(msgTimeoutId);
//                 msgTimeoutId = null;
//             }
//         }
//     };

//     form.addEventListener("submit", async (e) => {
//         e.preventDefault();
//         const fd = new FormData(form);
//         const nowEmail = fd.get("nowEmail");
//         const oldPassword = fd.get("oldPassword");
//         const newPassword = fd.get("newPassword");
//         const confirm = fd.get("confirm");

//         if (newPassword !== confirm) return show("password not match");

//         try {
//         // Call the API to change your password.
//         const res = await fetch("/auth/password", {
//             method: "PUT",
//             headers: { "Content-Type": "application/json" }, // access_token taken from httpOnly cookie
//             body: JSON.stringify({ oldPassword, newPassword, nowEmail }),
//         });
//         if (res.status === 401) {
//             // token expired -> try refresh one time
//             const r = await fetch("/auth/refresh", { method: "POST" });
//             if (!r.ok)
//             return show("Phiên đăng nhập hết hạn. Vui lòng đăng nhập lại.");
//             // done refresh -> call again 
//             const retry = await fetch("/auth/password", {
//             method: "PUT",
//             headers: { "Content-Type": "application/json" },
//             body: JSON.stringify({ oldPassword, newPassword, nowEmail }),
//             });
//             if (!retry.ok) {
//             const j = await retry.json().catch(() => ({}));
//             return show(j.error || "Đổi mật khẩu thất bại");
//             }
//         } else if (!res.ok) {
//             const j = await res.json().catch(() => ({}));
//             return show(j.error || "Đổi mật khẩu thất bại");
//         }

//         show("Đổi mật khẩu thành công. Đang đăng xuất...", true);

//         // API of yours after clear refresh_token;  so I proactively deleted the access_token on the client side:
//         document.cookie = "access_token=; Path=/; Max-Age=0; SameSite=Strict";

//         // redirect to login after 1.2s
//         setTimeout(() => {
//             window.location.href = "/auth/login";
//         }, 1200);
//         } catch (err) {
//         console.error(err);
//         show("Lỗi hệ thống. Thử lại sau.");
//         }
//     });
// })();

    (() => {
    let msgTimeoutId = null;

    /* ===============================
    * Inline message (form-level)
    * =============================== */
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

    /* ===============================
    * Password toggle
    * =============================== */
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

    /* ===============================
    * Submit handler
    * =============================== */
    const form = document.getElementById("changePwForm");
    if (!form) return;

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const fd = new FormData(form);
        const nowEmail = fd.get("nowEmail");
        const oldPassword = fd.get("oldPassword");
        const newPassword = fd.get("newPassword");
        const confirm = fd.get("confirm");

        // Client-side validation
        if (!nowEmail || !oldPassword || !newPassword) {
        return showInline("Please fill all fields");
        }

        if (newPassword !== confirm) {
        return showInline("password not match");
        }

        try {
        let res = await fetch("/auth/password", {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ oldPassword, newPassword, nowEmail }),
        });

        // Access token expired → refresh once
        if (res.status === 401) {
            const refresh = await fetch("/auth/refresh", { method: "POST" });
            if (!refresh.ok) {
            showToast("error", "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.");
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
            showToast("error", j.message || "Change password failed");
            return;
        }

        // SUCCESS
        showToast("success", "Change password successfully. You will be logged out...");

        // Clear access token on client side
        document.cookie = "access_token=; Path=/; Max-Age=0; SameSite=Strict";

        setTimeout(() => {
            window.location.href = "/auth/login";
        }, 1200);

        } catch (err) {
        console.error(err);
        showToast("error", "Lỗi hệ thống. Vui lòng thử lại sau.");
        }
    });
    })();
