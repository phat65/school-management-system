/* public/js/modules/admin/lecturer.js */

document.addEventListener('DOMContentLoaded', function() {
    // 1. Khai báo biến (Lấy sau khi web tải xong để tránh lỗi null)
    const modal = document.getElementById('lecturerModal');
    const form = document.getElementById('lecturerForm');
    const modalTitle = document.getElementById('modalTitle');
    const inputId = document.getElementById('lecturerId');

    // 2. Định nghĩa hàm Global (Gắn vào window) để HTML gọi được
    window.openLecturerModal = function(mode, data = null) {
        if (!modal) return; // Kiểm tra an toàn

        modal.style.display = 'flex';
        
        if (mode === 'edit' && data) {
            // --- CHẾ ĐỘ SỬA ---
            modalTitle.innerText = 'Cập nhật thông tin giảng viên';
            form.action = `/admin/lecturers/update/${data.id}`;
            
            // Điền dữ liệu
            inputId.value = data.id;
            // Dùng cú pháp (data.abc || '') để tránh lỗi nếu dữ liệu null
            if(document.getElementById('full_name')) document.getElementById('full_name').value = data.full_name || '';
            if(document.getElementById('staff_code')) document.getElementById('staff_code').value = data.staff_code || '';
            if(document.getElementById('email')) document.getElementById('email').value = data.email || '';
            if(document.getElementById('dob')) document.getElementById('dob').value = data.dob || '';
            if(document.getElementById('gender')) document.getElementById('gender').value = data.gender || 'Nam';
            if(document.getElementById('phone')) document.getElementById('phone').value = data.phone || '';
            
            // Map 2 trường mới (Bằng cấp, Học hàm)
            if(document.getElementById('degree')) document.getElementById('degree').value = data.degree || 'Thạc sĩ';
            if(document.getElementById('academic_rank')) document.getElementById('academic_rank').value = data.academic_rank || '';
            
            if(document.getElementById('department')) document.getElementById('department').value = data.department || '';
            if(document.getElementById('room')) document.getElementById('room').value = data.room || '';
            if(document.getElementById('address')) document.getElementById('address').value = data.address || '';

        } else {
            // --- CHẾ ĐỘ THÊM MỚI ---
            modalTitle.innerText = 'Thêm mới giảng viên';
            form.action = '/admin/lecturers/store';
            form.reset();
            inputId.value = '';
        }
    };

    window.closeModal = function() {
        if (modal) modal.style.display = 'none';
    };

    // 3. Xử lý đóng khi click ra ngoài
    window.onclick = function(event) {
        if (event.target == modal) {
            closeModal();
        }
    };
});