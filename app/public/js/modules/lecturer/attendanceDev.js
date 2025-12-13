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
    config._currentUserIdStr = config.currentUserId || '';
    if (config._currentUserIdStr && config._currentUserIdStr !== '') {
        config.currentUserId = Number(config._currentUserIdStr);
    } else {
        config.currentUserId = null;
    }
    delete config._currentUserIdStr;

    let originalStates = {};

    // Update select color based on value
    function updateSelectStyle(sel){
        sel.classList.remove('bg-green-100','text-green-700','bg-red-100','text-red-700','bg-orange-100','text-orange-700', 'bg-blue-100', 'text-blue-700');
        const v = sel.value;
        if(v === 'present') sel.classList.add('bg-green-100','text-green-700');
        else if(v === 'absent') sel.classList.add('bg-red-100','text-red-700');
        else if(v === 'late') sel.classList.add('bg-orange-100','text-orange-700');
        else if (v === 'excused') sel.classList.add('bg-blue-100','text-blue-700');
    }

    // Snapshot initial state for change detection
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

    // Fetch session data and update UI
    function loadSession(sessionNumber) {
        const url = new URL(`${config.apiBaseUrl}/${config.classId}/students/attendance`, window.location.origin);
        if (sessionNumber) url.searchParams.set('sessionNumber', sessionNumber);
        if (config.scheduleId) url.searchParams.set('scheduleId', config.scheduleId);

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
                
                // Find matching record in attendance_all
                const allRecs = enrollment.attendance_all || enrollment.attendance_records || [];
                let rec = null;

                if (allRecs.length > 0 && sessionNumber) {
                    const sNum = String(sessionNumber);
                    const schedId = config.scheduleId ? String(config.scheduleId) : null;

                    rec = allRecs.find(a => {
                        if (!a) return false;
                        const aSess = a.session_number !== undefined ? String(a.session_number) : null;
                        const aSched = a.schedule_id !== undefined ? String(a.schedule_id) : null;
                        
                        if (aSess !== sNum) return false;
                        if (schedId && aSched && aSched !== schedId) return false;
                        return true;
                    });
                }

                // Update DOM element
                const sel = document.querySelector(`.status-select[data-student-id="${studentId}"][data-enrollment-id="${enrollmentId}"]`);
                if (sel) {
                    if (rec) {
                        // Match found: Set existing state
                        sel.value = rec.status || 'present';
                        sel.setAttribute('data-attendance-id', rec.attendance_id || '');
                        sel.setAttribute('data-attendance-date', rec.attendance_date || '');
                        sel.setAttribute('data-session-number', rec.session_number);
                    } else {
                        // No match: Reset to Create mode state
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

    // Get list of modified records
    function getChangedRecords() {
        const selects = document.querySelectorAll('.status-select');
        const changed = [];
        const today = new Date().toISOString().split('T')[0];
        
        selects.forEach(function(sel) {
            const key = sel.getAttribute('data-student-id') + '-' + sel.getAttribute('data-enrollment-id');
            const currentValue = sel.value;
            const orig = originalStates[key] ? originalStates[key].value : undefined;

            if (orig !== currentValue && currentValue !== '') {
                const attDate = sel.getAttribute('data-attendance-date');
                const sess = sel.getAttribute('data-session-number');
                changed.push({
                    student_id: parseInt(sel.getAttribute('data-student-id')),
                    status: currentValue,
                    attendance_id: sel.getAttribute('data-attendance-id') ? parseInt(sel.getAttribute('data-attendance-id')) : null,
                    session_number: (sess && sess !== '') ? Number(sess) : null,
                    attendance_date: (config.sessionNumber) ? null : ((attDate) ? attDate : today),
                    schedule_id: (config.scheduleId) ? Number(config.scheduleId) : null
                });
            }
        });
        return changed;
    }

    document.addEventListener('DOMContentLoaded', function(){
        // Init styles
        const selects = document.querySelectorAll('.status-select');
        selects.forEach(function(s){
            updateSelectStyle(s);
            s.addEventListener('change', function(){ updateSelectStyle(s); });
        });

        // Capture initial
        captureInitialState();

        // Handle Session Dropdown Change
        const sessionSelect = document.getElementById('sessionSelect');
        if (sessionSelect) {
            sessionSelect.addEventListener('change', function(){
                const val = sessionSelect.value ? String(sessionSelect.value).trim() : '';
                config.sessionNumber = val; // Update config state
                loadSession(val || null);   // Reload grid data
            });
        }

        // Handle Save Button
        const saveBtn = document.getElementById('saveAttendanceBtn');
        if (saveBtn) {
            saveBtn.addEventListener('click', function(e) {
                e.preventDefault();

                if (!config.currentUserId) {
                    alert('Please login to save attendance.');
                    return;
                }

                const changed = getChangedRecords();
                const isCreateMode = (!config.sessionNumber || config.sessionNumber === '');

                // Handle no changes case
                if (!changed || changed.length === 0) {
                    if (isCreateMode) {
                        if (!confirm("No changes detected. Create new session with all students marked 'Present'?")) return;
                    } else {
                        alert('No changes to save.');
                        return;
                    }
                }

                const toUpdate = changed.filter(r => r.attendance_id && Number(r.attendance_id) > 0);
                const toCreate = changed.filter(r => !r.attendance_id);

                // Helper: Post new records
                function postCreates(records) {
                    if ((!records || records.length === 0) && !isCreateMode) {
                        return Promise.resolve({ success: true });
                    }

                    const today = new Date().toISOString().split('T')[0];
                    const payloadRecords = (records || []).map(rec => ({
                        student_id: rec.student_id,
                        status: rec.status,
                        session_number: isCreateMode ? undefined : rec.session_number,
                        attendance_date: rec.attendance_date || today,
                        schedule_id: rec.schedule_id, 
                        recorded_by: config.currentUserId
                    }));

                    const payload = {
                        class_id: parseInt(config.classId),
                        recorded_by: config.currentUserId,
                        attendanceArray: payloadRecords,
                        create_for_all: isCreateMode // Tell backend to auto-fill missing students if creating
                    };

                    if (config.scheduleId) payload.schedule_id = parseInt(config.scheduleId);

                    return fetch(`${config.apiBaseUrl}/${config.classId}/attendance/bulk`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                        body: JSON.stringify(payload)
                    }).then(r => r.json());
                }

                // Helper: Patch existing records
                function patchUpdates(records) {
                    if (!records || records.length === 0) return Promise.resolve([]);
                    const promises = records.map(record => {
                        const payload = { 
                            attendance_id: record.attendance_id,
                            status: record.status, 
                            recorded_by: config.currentUserId 
                        };
                        return fetch(`${config.apiBaseUrl}/${config.classId}/attendance`, {
                            method: 'PATCH',
                            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-Requested-With': 'XMLHttpRequest' },
                            body: JSON.stringify(payload)
                        }).then(r => r.json());
                    });
                    return Promise.all(promises);
                }

                // Execute Save
                Promise.resolve()
                .then(() => postCreates(toCreate))
                .then(createResult => {
                    if (createResult && createResult.success === false) throw new Error(createResult.message);
                    return patchUpdates(toUpdate);
                })
                .then(patchResults => {
                    const anyFailed = Array.isArray(patchResults) && patchResults.some(r => !(r && r.success === true));
                    if (anyFailed) {
                        alert('Some records failed to update.');
                    } else {
                        alert('Attendance saved successfully!');
                        window.location.reload(); 
                    }
                })
                .catch(err => {
                    console.error('Save error:', err);
                    alert('Error: ' + (err.message || err));
                });
            });
        }
    });
})();