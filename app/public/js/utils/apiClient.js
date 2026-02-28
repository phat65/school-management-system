// Simple API Client - Auto token refresh on 401, auto-send cookies
class APIClient {
    constructor(baseURL = '') {
        this.baseURL = baseURL;
        this.isRefreshing = false;
    }

    async refreshToken() {
        if (this.isRefreshing) return true;
        
        this.isRefreshing = true;
        try {
            const res = await fetch(this.baseURL + '/auth/refresh', {
                method: 'POST',
                credentials: 'include',
                headers: { 'Content-Type': 'application/json' }
            });
            
            if (!res.ok) {
                window.location.href = '/auth/login?expired=1';
            }
            this.isRefreshing = false;
            return res.ok;
        } catch (e) {
            console.error('Token refresh failed:', e);
            window.location.href = '/auth/login?expired=1';
            return false;
        }
    }

    async request(endpoint, method = 'GET', data = null) {
        const options = {
            method,
            credentials: 'include',
            headers: { 'Content-Type': 'application/json' }
        };

        if (data) options.body = JSON.stringify(data);

        let res = await fetch(this.baseURL + endpoint, options);

        // Auto refresh token on 401
        if (res.status === 401) {
            if (await this.refreshToken()) {
                res = await fetch(this.baseURL + endpoint, options);
            }
        }

        return res;
    }

    get(endpoint) { return this.request(endpoint, 'GET'); }
    post(endpoint, data) { return this.request(endpoint, 'POST', data); }
    put(endpoint, data) { return this.request(endpoint, 'PUT', data); }
    delete(endpoint) { return this.request(endpoint, 'DELETE'); }
}

const apiClient = new APIClient('');
