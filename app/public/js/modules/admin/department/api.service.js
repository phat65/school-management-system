const API_BASE = '/admin/api';

export const DepartmentService = {
    // === DEPARTMENTS ===
    getDepartments: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/departments?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch departments');
        return data;
    },

    getDepartmentById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/departments/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch department');
        return data;
    },

    createDepartment: async (data) => {
        const res = await apiClient.post(`${API_BASE}/departments`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to create department');
        return result;
    },

    updateDepartment: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/departments/${id}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update department');
        return result;
    },

    deleteDepartment: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/departments/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete department');
        return data;
    },

    restoreDepartment: async (id) => {
        const res = await apiClient.post(`${API_BASE}/departments/${id}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore department');
        return data;
    },

    // === MAJORS ===
    getMajors: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/majors?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch majors');
        return data;
    },

    getMajorById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/majors/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch major');
        return data;
    },

    createMajor: async (data) => {
        const res = await apiClient.post(`${API_BASE}/majors`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to create major');
        return result;
    },

    updateMajor: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/majors/${id}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update major');
        return result;
    },

    deleteMajor: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/majors/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete major');
        return data;
    },

    restoreMajor: async (id) => {
        const res = await apiClient.post(`${API_BASE}/majors/${id}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore major');
        return data;
    },

    getLecturersForSelect: async (params = {}) => {
        try {
            const baseUrl = `${API_BASE}/lecturers?limit=1000&is_active=true`;
            let url = baseUrl;
            
            if (params.department_id) {
                url += `&department_id=${params.department_id}`;
            }
            
            const res = await apiClient.get(url);
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch lecturers');
            return data;
        } catch (e) {
            console.error(e);
            return { data: [] };
        }
    }
};