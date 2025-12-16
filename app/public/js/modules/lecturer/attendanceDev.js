(function(){ 
    // Parse config
    let config = {};
    try {
        const node = document.getElementById('attendance-config');
        if (node) {
            const txt = node.textContent || node.innerText || '';
            if (txt) config = JSON.parse(txt);
        }
    } catch (e) {
        console.warn('Failed to parse config', e);
        config = { classId: '', scheduleId: '', sessionNumber: '', currentUserId: '', apiBaseUrl: '/classes' };
    }

    // Normalize user ID
    if (config.currentUserId) config.currentUserId = Number(config.currentUserId);
    else config.currentUserId = null;

    let originalStates = {};

    function updateSelectStyle(sel){
        sel.classList.remove('bg-green-100','text-green-700','bg-red-100','text-red-700','bg-orange-100','text-orange-700', 'bg-blue-100', 'text-blue-700');
        const v = sel.value;
        if(v === 'present') sel.classList.add('bg-green-100','text-green-700');
        else if(v === 'absent') sel.classList.add('bg-red-100','text-red-700');
        else if(v === 'late') sel.classList.add('bg-orange-100','text-orange-700');
        else if (v === 'excused') sel.classList.add('bg-blue-100','text-blue-700');
    }

    function captureInitialState() {
        const selects = document.querySelectorAll('.status-select');
        selects.forEach(function(sel) {
            const key = sel.getAttribute('data-student-id') + '-' + sel.getAttribute('data-enrollment-id');
            originalStates[key] = {
                value: sel.value,
                attendance_id: sel.getAttribute('data-attendance-id') || '',
                attendance_date: sel.getAttribute('data-attendance-date') || '',
                session_number: sel.getAttribute('data-session-number') || ''
            };
        });
    }

    function loadSession(sessionNumber) {
        // Load data logic (giữ nguyên logic hiển thị vì nó đang ổn)
        const url = new URL(`${config.apiBaseUrl}/${config.classId}/students/attendance`, window.location.origin);
        if (sessionNumber) url.searchParams.set('sessionNumber', sessionNumber);
        
        fetch(url.toString(), { 
            method: 'GET', 
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' } 
        })
        .then(r => r.json())
        .then(data => {
            if (!data || !data.success) return;
            const enrollments = data.data || [];
            
            enrollments.forEach(enrollment => {
                const studentId = enrollment.student_id;
                const enrollmentId = enrollment.enrollment_id;
                const allRecs = enrollment.attendance_all || enrollment.attendance_records || [];
                let rec = null;

                if (allRecs.length > 0 && sessionNumber) {
                    const sNum = String(sessionNumber);
                    rec = allRecs.find(a => {
                        if (!a) return false;
                        const aSess = a.session_number !== undefined ? String(a.session_number) : null;
                        return aSess === sNum;
                    });
                }

                const sel = document.querySelector(`.status-select[data-student-id="${studentId}"][data-enrollment-id="${enrollmentId}"]`);
                if (sel) {
                    if (rec) {
                        sel.value = rec.status || 'present';
                        sel.setAttribute('data-attendance-id', rec.attendance_id || '');
                        sel.setAttribute('data-attendance-date', rec.attendance_date || '');
                        sel.setAttribute('data-session-number', rec.session_number);
                    } else {
                        sel.value = 'present';
                        sel.setAttribute('data-attendance-id', '');
                        sel.setAttribute('data-attendance-date', '');
                        sel.setAttribute('data-session-number', '');
                    }
                    updateSelectStyle(sel);
                }
            });
            captureInitialState();
        })
        .catch(err => console.error('Error loading session:', err));
    }

    document.addEventListener('DOMContentLoaded', function(){
        const selects = document.querySelectorAll('.status-select');
        selects.forEach(function(s){
            updateSelectStyle(s);
            s.addEventListener('change', function(){ updateSelectStyle(s); });
        });
        captureInitialState();

        const sessionSelect = document.getElementById('sessionSelect');
        if (sessionSelect) {
            sessionSelect.addEventListener('change', function(){
                const val = sessionSelect.value ? String(sessionSelect.value).trim() : '';
                config.sessionNumber = val;
                loadSession(val || null);
            });
        }

        const saveBtn = document.getElementById('saveAttendanceBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', function(e) {
                e.preventDefault();

                if (!config.currentUserId) {
                    alert('Please login to save attendance.');
                    return;
                }

                const originalText = saveBtn.innerHTML;
                saveBtn.disabled = true;
                saveBtn.innerHTML = '<span>Saving...</span>';

                // [QUAN TRỌNG] Tạo payload khớp với LecturerController
                const attendanceUpdates = []; // Đổi tên biến cho khớp
                const domSelects = document.querySelectorAll('.status-select');
                
                domSelects.forEach(function(sel) {
                    attendanceUpdates.push({
                        student_id: parseInt(sel.getAttribute('data-student-id')),
                        status: sel.value,
                        notes: '' // Thêm notes nếu cần
                    });
                });

                if (attendanceUpdates.length === 0) {
                    alert('No students found.');
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = originalText;
                    return;
                }

                // Payload chuẩn cho LecturerController
                const payload = {
                    classId: parseInt(config.classId),
                    scheduleId: config.scheduleId ? Number(config.scheduleId) : null,
                    sessionNumber: config.sessionNumber || null,
                    attendanceUpdates: attendanceUpdates // Gửi danh sách cập nhật
                };

                // [SỬA URL] Gọi vào Route của Lecturer (Luồng 2)
                // Giả sử lecturerRoute được mount tại /lecturer
                const API_URL = '/lecturer/attendance/bulk-update'; 

                console.log("Sending to:", API_URL, payload);

                fetch(API_URL, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                    body: JSON.stringify(payload)
                })
                .then(r => {
                    if (!r.ok) throw new Error(`Server returned ${r.status}`);
                    return r.json();
                })
                .then(data => {
                    if (data && data.success) {
                        saveBtn.innerHTML = '<span>Saved! Reloading...</span>';
                        setTimeout(() => window.location.reload(), 800);
                    } else {
                        throw new Error(data.message || 'Unknown error occurred');
                    }
                })
                .catch(err => {
                    console.error('Save error:', err);
                    alert('Error: ' + (err.message || err));
                    saveBtn.disabled = false;
                    saveBtn.innerHTML = originalText;
                });
            });
        }
    });
})();