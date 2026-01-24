(function() {
    // --- Configuration ---
    // Refresh token lifetime: 2 days in database
    // Auto logout after 60 minutes idle for security

    // Test configuration (commented out)
    // const IDLE_TIMEOUT = 20 * 1000;          // 20 seconds
    // const REFRESH_THRESHOLD_BASE = 5 * 1000; // 5 seconds
    // const CHECK_INTERVAL = 2 * 1000;         // 2 seconds
    
    const IDLE_TIMEOUT = 60 * 60 * 1000;        // 60 minutes auto-logout when idle
    const REFRESH_THRESHOLD_BASE = 50 * 60 * 1000; // 50 minutes - refresh token expires (1h)
    const CHECK_INTERVAL = 5 * 60 * 1000;   // 5 minute check frequency - keep session fresh

    // API Endpoints
    const API_REFRESH = '/auth/refresh';
    const API_LOGOUT = '/auth/logout';

    // --- State Management ---
    let lastActivityTime = Date.now();
    let lastRefreshTime = Date.now();
    let logoutTimer = null;
    let isRefreshing = false;

    // Jitter: Randomize refresh time (0-30s) to prevent server spikes
    const refreshJitter = Math.floor(Math.random() * 30 * 1000);
    const effectiveRefreshThreshold = REFRESH_THRESHOLD_BASE + refreshJitter;

    // --- Core Logic ---

    // Handle user interaction (Reset idle timer & check for wake-from-sleep)
    function updateActivity() {
        const now = Date.now();
        lastActivityTime = now;

        // Reset logout timer
        clearTimeout(logoutTimer);
        logoutTimer = setTimeout(autoLogout, IDLE_TIMEOUT);

        // Immediate refresh if waking from system sleep
        if (now - lastRefreshTime > effectiveRefreshThreshold) {
            refreshToken();
        }
    }

    // Periodic background check (Keep session alive even when idle)
    async function periodicCheck() {
        const now = Date.now();
        const tokenAge = now - lastRefreshTime;
        const idleTime = now - lastActivityTime;

        // Refresh if token is old (regardless of idle state)
        // This prevents token expiration when user returns after being idle
        if (tokenAge > effectiveRefreshThreshold) {
            await refreshToken();
        }
        
        // Check if user has been idle too long (for security)
        if (idleTime > IDLE_TIMEOUT) {
            autoLogout();
        }
    }

    async function refreshToken() {
        if (isRefreshing) return;
        isRefreshing = true;

        try {
            const response = await fetch(API_REFRESH, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' }
            });

            if (response.ok) {
                lastRefreshTime = Date.now();
            } else if (response.status === 401 || response.status === 403) {
                autoLogout();
            } else {
                console.error('[Auto Refresh]Refresh failed:', response.status, response.statusText);
            }
        } catch (error) {
            console.error('[Auto Refresh] Network error:', error.message);
        } finally {
            isRefreshing = false;
        }
    }

    function autoLogout() {
        console.warn('Session timed out. Logging out...');
        
        fetch(API_LOGOUT, { method: 'POST' })
            .then(() => {
                window.location.href = '/?timeout=2'; 
            })
            .catch(() => {
                window.location.href = '/?timeout=2';
            });
    }
    // --- Initialization ---
    function init() {
        const events = ['mousedown', 'mousemove', 'keypress', 'scroll', 'touchstart', 'click'];
        
        // Passive listeners for better performance
        events.forEach(evt => {
            document.addEventListener(evt, updateActivity, { passive: true });
        });

        updateActivity();
        setInterval(periodicCheck, CHECK_INTERVAL);
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})();