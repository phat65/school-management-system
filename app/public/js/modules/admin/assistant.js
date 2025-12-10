/* file: app/public/js/modules/admin/assistant.js */

document.addEventListener('DOMContentLoaded', function() {
    // 1. Lấy element
    const modal = document.getElementById('assistantModal');
    const form = document.getElementById('assistantForm');
    const modalTitle = document.getElementById('modalTitle');
    const inputId = document.getElementById('assistantId');

    // 2. Hàm MỞ Modal (Tên riêng biệt)
    window.openAssistantModal = function(mode, data = null) {
        if (!modal) return;

        modal.style.display = 'flex';
        
        if (mode === 'edit' && data) {
            // Chế độ Sửa
            if(modalTitle) modalTitle.innerText = 'Cập nhật thông tin trợ lý';
            if(form) form.action = `/admin/assistants/update/${data.id}`;
            
            if(inputId) inputId.value = data.id;
            
            // Helper để gán giá trị an toàn
            const setVal = (id, val) => {
                const el = document.getElementById(id);
                if (el) el.value = val || '';
            };

            setVal('full_name', data.full_name);
            setVal('staff_code', data.staff_code);
            setVal('email', data.email);
            setVal('dob', data.dob);
            setVal('gender', data.gender || 'Nam');
            setVal('phone', data.phone);
            setVal('department', data.department);
            setVal('major', data.major);
            setVal('room', data.room);
            setVal('address', data.address);

        } else {
            // Chế độ Thêm mới
            if(modalTitle) modalTitle.innerText = 'Thêm mới trợ lý khoa';
            if(form) {
                form.action = '/admin/assistants/store';
                form.reset();
            }
            if(inputId) inputId.value = '';
        }
    };

    // 3. Hàm ĐÓNG Modal (Tên riêng biệt)
    window.closeAssistantModal = function() {
        if (modal) modal.style.display = 'none';
    };

    // 4. Sự kiện click ra ngoài (Dùng addEventListener để không đánh nhau với Lecturer)
    window.addEventListener('click', function(event) {
        if (event.target === modal) {
            window.closeAssistantModal();
        }
    });
});