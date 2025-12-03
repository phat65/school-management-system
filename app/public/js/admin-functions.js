// Modal functions for admin
window.openModal = function(mode, userId) {
    const modal = document.getElementById('user-modal');
    const form = document.getElementById('user-form');
    const title = document.getElementById('modal-title');
    
    if (mode === 'add') {
        title.textContent = 'Thêm tài khoản mới';
        form.reset();
    } else if (mode === 'edit') {
        title.textContent = 'Chỉnh sửa tài khoản';
        // Load user data here
        // TODO: Fetch user data and populate form
    }
    
    modal.style.display = 'flex';
};

window.closeModal = function() {
    const modal = document.getElementById('user-modal');
    modal.style.display = 'none';
};

window.saveUser = function(event) {
    event.preventDefault();
    
    const userId = document.getElementById('user-id').value;
    const userData = {
        name: document.getElementById('user-name').value,
        email: document.getElementById('user-email').value,
        role: document.getElementById('user-role').value,
        status: document.getElementById('user-status').value
    };
    
    console.log('Saving user:', userData);
    
    // TODO: Send data to server
    // After success:
    window.closeModal();
    alert('Lưu thành công!');
};

window.searchUser = function() {
    const searchTerm = document.getElementById('search-input').value.toLowerCase();
    const tableBody = document.getElementById('account-table-body');
    const rows = tableBody.getElementsByTagName('tr');
    
    for (let row of rows) {
        const text = row.textContent.toLowerCase();
        row.style.display = text.includes(searchTerm) ? '' : 'none';
    }
};

window.switchTab = function(tabName) {
    // Remove active from all tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });
    
    // Add active to clicked tab
    event.target.classList.add('active');
    
    // TODO: Filter table by role
    console.log('Switching to tab:', tabName);
};