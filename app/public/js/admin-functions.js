// ==================================================
// FILE: public/js/admin-functions.js
// CHỨC NĂNG: Xử lý nghiệp vụ Admin (CRUD Tài khoản)
// ==================================================

const API_URL = 'http://localhost:3000/api'; // Đảm bảo đúng port Server
let currentTab = 'teacher';
let editingID = null;
let globalUsers = [];

// Tải dữ liệu ngay khi file này chạy (nếu đang ở trang có bảng)
document.addEventListener("DOMContentLoaded", () => {
    if (document.getElementById('account-table-body')) {
        renderAccountList();
    }
});

// --- CÁC HÀM GẮN VÀO WINDOW (Để HTML gọi được) ---

window.switchTab = function(tabName) {
    currentTab = tabName;
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        // So sánh text hoặc onclick để active
        if (btn.innerText.toLowerCase().includes(tabName === 'teacher' ? 'giảng viên' : (tabName === 'student' ? 'sinh viên' : 'admin'))) {
            btn.classList.add('active');
        }
    });
    renderAccountList();
};

window.openModal = async function(mode, id = null) {
    const modal = document.getElementById('user-modal');
    const title = document.getElementById('modal-title');
    const form = document.getElementById('user-form');
    
    if (!modal) return;
    modal.style.display = 'flex';

    if (mode === 'add') {
        editingID = null;
        if(title) title.innerText = 'Thêm tài khoản mới';
        if(form) form.reset();
        if(document.getElementById('input-code')) document.getElementById('input-code').disabled = false;
    } else {
        editingID = id;
        if(title) title.innerText = 'Cập nhật tài khoản';
        if(document.getElementById('input-code')) document.getElementById('input-code').disabled = true;
        
        // Điền dữ liệu cũ
        await fillFormData(id);
    }
};

window.closeModal = function() {
    const modal = document.getElementById('user-modal');
    if(modal) modal.style.display = 'none';
};

window.saveUser = async function(event) {
    event.preventDefault();
    
    const userData = {
        name: document.getElementById('input-name').value,
        code: document.getElementById('input-code').value,
        email: document.getElementById('input-email').value,
        dept: document.getElementById('input-dept').value,
        dob: document.getElementById('input-dob').value,
        role: currentTab,
        status: 'active'
    };

    try {
        let response;
        if (editingID === null) {
            // POST: Thêm mới
            response = await fetch(`${API_URL}/users`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
        } else {
            // PUT: Cập nhật
            response = await fetch(`${API_URL}/users/${editingID}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(userData)
            });
        }

        if (response.ok) {
            alert('Thành công!');
            window.closeModal();
            globalUsers = []; // Reset cache để tải lại mới nhất
            renderAccountList();
        } else {
            const err = await response.json();
            alert('Lỗi: ' + (err.error || JSON.stringify(err)));
        }
    } catch (error) {
        console.error(error);
        alert('Không kết nối được Server!');
    }
};

window.deleteUser = async function(id) {
    if (!confirm('Bạn chắc chắn muốn xóa?')) return;
    try {
        const res = await fetch(`${API_URL}/users/${id}`, { method: 'DELETE' });
        if (res.ok) {
            alert('Đã xóa!');
            globalUsers = [];
            renderAccountList();
        } else {
            alert('Lỗi khi xóa');
        }
    } catch (error) { console.error(error); }
};

window.searchUser = function() {
    const keyword = document.getElementById('search-input').value.toLowerCase();
    renderAccountList(keyword);
};

// --- HÀM NỘI BỘ ---

async function fetchUsers() {
    try {
        const res = await fetch(`${API_URL}/users`);
        return await res.json();
    } catch (e) { return []; }
}

async function fillFormData(id) {
    let users = globalUsers.length ? globalUsers : await fetchUsers();
    const user = users.find(u => u.id === id);
    if (user) {
        document.getElementById('input-name').value = user.name;
        document.getElementById('input-code').value = user.code;
        document.getElementById('input-email').value = user.email;
        document.getElementById('input-dept').value = user.dept;
        document.getElementById('input-dob').value = user.dob ? user.dob.split('T')[0] : '';
    }
}

async function renderAccountList(keyword = "") {
    const tbody = document.getElementById('account-table-body');
    if (!tbody) return;

    // Logic Cache đơn giản: Nếu chưa có data hoặc đang search thì fetch lại (hoặc dùng cache)
    let users = globalUsers.length > 0 && !keyword ? globalUsers : await fetchUsers();
    if (!keyword) globalUsers = users;

    const filtered = users.filter(u => {
        const roleMatch = u.role === currentTab;
        const searchMatch = !keyword || 
                            u.name.toLowerCase().includes(keyword) || 
                            u.code.toLowerCase().includes(keyword);
        return roleMatch && searchMatch;
    });

    if (filtered.length === 0) {
        tbody.innerHTML = '<tr><td colspan="6" style="text-align:center; padding:20px">Không có dữ liệu</td></tr>';
        return;
    }

    let html = '';
    filtered.forEach(u => {
        html += `
            <tr style="border-bottom: 1px solid #eee;">
                <td style="padding:15px">${u.name}</td>
                <td>${u.code}</td>
                <td>${u.email}</td>
                <td>${u.dob ? u.dob.split('T')[0] : ''}</td>
                <td>${u.dept}</td>
                <td style="text-align:center">
                    <button class="action-btn" onclick="window.openModal('edit', ${u.id})"><i class="fa-solid fa-pen"></i></button>
                    <button class="action-btn" style="color:red" onclick="window.deleteUser(${u.id})"><i class="fa-solid fa-trash"></i></button>
                </td>
            </tr>
        `;
    });
    tbody.innerHTML = html;
}