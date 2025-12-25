(function (global) {
  const DEFAULTS = {
    apiPath: '/api/schedules',
    includeInactive: true,
    notifyDelayMs: 500, // wait for app load
    sessionPrefix: 'has_notified_',
    debug: false
  };

  function log(...args) {
    if (currentOptions.debug) console.debug('[announcementSchedule]', ...args);
  }

  let currentOptions = { ...DEFAULTS };

  function _getAppValues() {
    const app = global.__APP__ || {};
    return {
      role: app.role || app.roleKey || app.rawRole || null,
      id: app.currentUserId || app.currentUserId || app.userId || null
    };
  }

  function _formatDateKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  async function _fetchSchedulesForMonth(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    
    const url = `${currentOptions.apiPath}?year=${year}&month=${parseInt(month)}&includeInactive=${currentOptions.includeInactive}`;
    log('Fetching schedules for', `${year}-${month}`, url);

    const response = await fetch(url, { credentials: 'same-origin' });
    if (!response.ok) {
      log('Fetch failed', response.status);
      return []; 
    }
    const payload = await response.json();
    return payload && Array.isArray(payload.data) ? payload.data : [];
  }

  function _filterForLecturer(data, role, id) {
    if (role !== 'lecturer' || !id) return data;
    
    // Filter schedules where the lecturer is actually teaching
    return data.filter(sch => {
      // Get the actual teaching lecturer ID
      // Priority: If lecturer_id is set (substitute), use it; otherwise use primary_lecturer_id from class
      const teachingLecturerId = sch.lecturer_id || sch.primary_lecturer_id;
      
      return String(teachingLecturerId) === String(id);
    });
  }

  function _matchScheduleForDay(sch, targetKey) {
    if (!sch) return false;
    if ((sch.deleted_dates || []).includes(targetKey)) return false;

    let isMatch = false;
    if (sch.effective_from && sch.effective_to && sch.effective_from === sch.effective_to) {
      if (sch.effective_from === targetKey) isMatch = true;
    } else {
      const targetDateObj = new Date(targetKey);
      const dayOfW = targetDateObj.getDay() === 0 ? 7 : targetDateObj.getDay(); // 1=Mon, 7=Sun
      
      if (sch.day_of_week === dayOfW &&
        targetKey >= sch.effective_from &&
        (!sch.effective_to || targetKey <= sch.effective_to)) {
        isMatch = true;
      }
    }
    if (!isMatch) return false;
    
    // check cancelled dates 
    const isException = (sch.cancelled_dates || []).includes(targetKey);
    return sch.is_active ? !isException : isException;
  }

  
  function _showToast(countToday, countTomorrow, dateStrToday, dateStrTomorrow, navigateDateKey, userRole) {
 
    const i18n = (window.i18nData && window.i18nData.announcement) || {
        prefix: 'You have ',
        today: ' classes Today',
        and: ' and ',
        tomorrow: ' classes Tomorrow',
        click: '. Click to view.'
    };

    const toast = document.createElement('div');
    toast.className = 'announcement-toast';
    
    
    let messageHtml = i18n.prefix;
    if (countToday > 0) {
        messageHtml += `<strong>${countToday}${i18n.today}</strong>`;
    }
    
    if (countToday > 0 && countTomorrow > 0) {
        messageHtml += i18n.and;
    }
    
    if (countTomorrow > 0) {
        messageHtml += `<strong>${countTomorrow}${i18n.tomorrow}</strong>`;
    }
    messageHtml += i18n.click;

    toast.style.cssText = `
      position: fixed; top: 80px; right: 20px;
      background:#333;color:#fff;padding:12px 16px;border-radius:8px;
      box-shadow:0 6px 20px rgba(0,0,0,0.25);z-index:2147483647;
      display:flex;align-items:center;gap:10px;cursor:pointer;font-family:Arial,sans-serif;
      max-width: 400px; line-height: 1.4;
    `;
    
    toast.innerHTML = `<i class="fa-solid fa-bell" style="color:#FFD700; font-size: 1.2em;"></i>
      <div>${messageHtml}</div>`;
      
    toast.onclick = () => {
      const safeRole = String(userRole || '').toLowerCase();
      
      // Nếu là student thì về trang student, ngược lại về trang lecturer
      const base = (safeRole === 'student') ? '/student/timetable' : '/lecturer/timetable';
      window.location.href = `${base}?targetDate=${navigateDateKey}`;
    };
    
    document.body.appendChild(toast);
    
    // animation
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    requestAnimationFrame(() => { toast.style.opacity = '1'; });
    
    // remove after 7s
    setTimeout(() => {
      if (document.body.contains(toast)) {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
      }
    }, 7000);
  }

  async function _runOnce(opts = {}) {
    try {
      const appVals = _getAppValues();
      const role = opts.role || appVals.role;
      const id = opts.id || appVals.id;
      currentOptions = { ...currentOptions, ...opts };

      if (role === 'assistant') {
        return;
      }
      if (!id) {
        log('no user id, skipping');
        return;
      }

      const today = new Date();
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      const todayKey = _formatDateKey(today);
      const tomorrowKey = _formatDateKey(tomorrow);
      
      const sessionKey = `${currentOptions.sessionPrefix}${todayKey}_${id}`;
      if (sessionStorage.getItem(sessionKey)) {
        log('already notified this session', sessionKey);
        return;
      }

      // trường hợp Today và Tomorrow khác tháng
      let rawData = await _fetchSchedulesForMonth(today);
      
      // nếu ngày mai sang tháng mới, fetch thêm tháng sau
      if (today.getMonth() !== tomorrow.getMonth()) {
          const nextMonthData = await _fetchSchedulesForMonth(tomorrow);
          rawData = rawData.concat(nextMonthData);
      }

      let filteredData = _filterForLecturer(rawData, role, id);

      // count class number
      const todayClasses = filteredData.filter(sch => _matchScheduleForDay(sch, todayKey));
      const tomorrowClasses = filteredData.filter(sch => _matchScheduleForDay(sch, tomorrowKey));

      const countToday = todayClasses.length;
      const countTomorrow = tomorrowClasses.length;

      if (countToday > 0 || countTomorrow > 0) {
        // hôm nay có lớp -> link tới hôm nay. ELSE -> link tới ngày mai
        const targetNavKey = (countToday > 0) ? todayKey : tomorrowKey;
        
        _showToast(
            countToday, 
            countTomorrow, 
            today.toLocaleDateString(), 
            tomorrow.toLocaleDateString(), 
            targetNavKey,
            role 
        );
        
        sessionStorage.setItem(sessionKey, 'true');
      } else {
        log('no classes today or tomorrow');
      }

    } catch (err) {
      log('error in announcementSchedule:', err);
    }
  }

  // Public API
  const instance = {
    init: function (opts) {
      currentOptions = { ...DEFAULTS, ...opts };
      // expose role for internal use if provided
      currentOptions.role = opts && opts.role ? opts.role : currentOptions.role;
      // small delay to allow page to set __APP__
      setTimeout(() => _runOnce(opts), currentOptions.notifyDelayMs);
    },
    runNow: function (opts) {
      return _runOnce(opts || {});
    },
    defaults: DEFAULTS
  };

  // expose globally
  global.announcementSchedule = instance;
})(window);