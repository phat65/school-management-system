const API_BASE = '/admin/api';

export const StaffService = {
    // === LECTURERS ===
    getLecturers: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/lecturers?${query}`);
        return res.json();
    },

    getLecturerById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/lecturers/${id}`);
        return res.json();
    },

    createLecturer: async (data) => {
        const res = await apiClient.post(`${API_BASE}/lecturers`, data);
        return res.json();
    },

    updateLecturer: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/lecturers/${id}`, data);
        return res.json();
    },

    deleteLecturer: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/lecturers/${id}`);
        return res.json();
    },

    restoreLecturer: async (id) => {
        const res = await apiClient.post(`${API_BASE}/lecturers/${id}/restore`, {});
        return res.json();
    },

    // === ASSISTANTS ===
    getAssistants: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/assistants?${query}`);
        return res.json();
    },

    getAssistantById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/assistants/${id}`);
        return res.json();
    },

    createAssistant: async (data) => {
        const res = await apiClient.post(`${API_BASE}/assistants`, data);
        return res.json();
    },

    updateAssistant: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/assistants/${id}`, data);
        return res.json();
    },

    deleteAssistant: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/assistants/${id}`);
        return res.json();
    },

    restoreAssistant: async (id) => {
        const res = await apiClient.post(`${API_BASE}/assistants/${id}/restore`, {});
        return res.json();
    },

    // === DEPARTMENTS ===
    getDepartments: async (isActive) => {
        try {
            const params = isActive ? '?is_active=true' : '';
            let res = await apiClient.get(`${API_BASE}/departments${params}`);
            
            if (!res.ok) {
                 res = await apiClient.get(`${API_BASE}/departments/simple${params}`);
            }
            
            const json = await res.json();
            return Array.isArray(json) ? json : (json.data || []);
        } catch (error) {
            console.error('Failed to load departments', error);
            return [];
        }
    }
};