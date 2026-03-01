const API_BASE = '/admin/api';

export const StaffService = {
    // === LECTURERS ===
    getLecturers: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/lecturers?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch lecturers');
        return data;
    },

    getLecturerById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/lecturers/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch lecturer');
        return data;
    },

    createLecturer: async (data) => {
        const res = await apiClient.post(`${API_BASE}/lecturers`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to create lecturer');
        return result;
    },

    updateLecturer: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/lecturers/${id}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update lecturer');
        return result;
    },

    deleteLecturer: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/lecturers/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete lecturer');
        return data;
    },

    restoreLecturer: async (id) => {
        const res = await apiClient.post(`${API_BASE}/lecturers/${id}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore lecturer');
        return data;
    },

    // === ASSISTANTS ===
    getAssistants: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/assistants?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch assistants');
        return data;
    },

    getAssistantById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/assistants/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch assistant');
        return data;
    },

    createAssistant: async (data) => {
        const res = await apiClient.post(`${API_BASE}/assistants`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to create assistant');
        return result;
    },

    updateAssistant: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/assistants/${id}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update assistant');
        return result;
    },

    deleteAssistant: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/assistants/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete assistant');
        return data;
    },

    restoreAssistant: async (id) => {
        const res = await apiClient.post(`${API_BASE}/assistants/${id}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore assistant');
        return data;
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