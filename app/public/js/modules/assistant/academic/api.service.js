const API_BASE = '/assistant/api';

export const AcademicService = {
    // --- SEMESTERS ---
    getSemesters: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/semesters?${query}`);
        return res.json();
    },

    getSemesterById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/semesters/${id}`);
        return res.json();
    },

    createSemester: async (data) => {
        const res = await apiClient.post(`${API_BASE}/semesters`, data);
        return res.json();
    },

    updateSemester: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/semesters/${id}`, data);
        return res.json();
    },

    deleteSemester: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/semesters/${id}`);
        return res.json();
    },

    restoreSemester: async (id) => {
        const res = await apiClient.post(`${API_BASE}/semesters/${id}/restore`, {});
        return res.json();
    },

    // --- COURSES ---
    getCourses: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/courses?${query}`);
        return res.json();
    },

    getCourseById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/courses/${id}`);
        return res.json();
    },

    createCourse: async (data) => {
        const res = await apiClient.post(`${API_BASE}/courses`, data);
        return res.json();
    },

    updateCourse: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/courses/${id}`, data);
        return res.json();
    },

    deleteCourse: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/courses/${id}`);
        return res.json();
    },

    restoreCourse: async (id) => {
        const res = await apiClient.post(`${API_BASE}/courses/${id}/restore`, {});
        return res.json();
    },

    // --- CLASSES ---
    getClasses: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/classes?${query}`);
        return res.json();
    },

    getClassById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/classes/${id}`);
        return res.json();
    },

    createClass: async (data) => {
        const res = await apiClient.post(`${API_BASE}/classes`, data);
        return res.json();
    },

    updateClass: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/classes/${id}`, data);
        return res.json();
    },

    deleteClass: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/classes/${id}`);
        return res.json();
    },

    // ---STUDENTS IN CLASS ---
    getClassStudents: async (classId) => {
        const res = await apiClient.get(`${API_BASE}/classes/${classId}/students`);
        return res.json();
    },

    addStudentsToClass: async (classId, data) => {
        const res = await apiClient.post(`${API_BASE}/classes/${classId}/students`, data);
        return res.json();
    },

    removeStudentFromClass: async (classId, studentId) => {
        const res = await apiClient.delete(`${API_BASE}/classes/${classId}/students/${studentId}`);
        return res.json();
    },

    updateEnrollmentType: async (classId, studentId, data) => {
        const res = await apiClient.put(`${API_BASE}/classes/${classId}/students/${studentId}/enrollment`, data);
        return res.json();
    },

    getAvailableStudents: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/students/available?${query}`);
        return res.json();
    },

    // --- LECTURERS ---
    getLecturersForSelect: async () => {
        try {
            const res = await apiClient.get(`${API_BASE}/lecturers/available?limit=1000&is_active=true`);
            return res.json();
        } catch (e) {
            console.error('Error fetching lecturers:', e);
            return { data: [] };
        }
    },

    // --- MAJORS ---
    getMajors: async (params = {}) => {
        try {
            const query = new URLSearchParams(params).toString();
            const url = query ? `${API_BASE}/majors?${query}` : `${API_BASE}/majors`;
            const res = await apiClient.get(url);
            return res.json();
        } catch (e) {
            console.error('Error fetching majors:', e);
            return { data: [] };
        }
    },

    // --- LECTURER MANAGEMENT FOR CLASSES ---
    getAvailableLecturers: async (params = {}) => {
        try {
            const query = new URLSearchParams(params).toString();
            const url = query ? `${API_BASE}/lecturers/available?${query}` : `${API_BASE}/lecturers/available`;
            const res = await apiClient.get(url);
            return res.json();
        } catch (e) {
            console.error('Error fetching available lecturers:', e);
            return { data: [] };
        }
    },

    getClassLecturers: async (classId, params = {}) => {
        try {
            const query = new URLSearchParams(params).toString();
            const url = query ? `${API_BASE}/classes/${classId}/lecturers?${query}` : `${API_BASE}/classes/${classId}/lecturers`;
            const res = await apiClient.get(url);
            return res.json();
        } catch (e) {
            console.error('Error fetching class lecturers:', e);
            return { data: [] };
        }
    },

    addLecturerToClass: async (classId, data) => {
        const res = await apiClient.post(`${API_BASE}/classes/${classId}/lecturers`, data);
        return res.json();
    },

    removeLecturerFromClass: async (classId, lecturerId) => {
        const res = await apiClient.delete(`${API_BASE}/classes/${classId}/lecturers/${lecturerId}`);
        return res.json();
    },

    restoreLecturerToClass: async (classId, lecturerId) => {
        const res = await apiClient.put(`${API_BASE}/classes/${classId}/lecturers/${lecturerId}/restore`, {});
        return res.json();
    },

    updateClassLecturer: async (classId, lecturerId, data) => {
        const res = await apiClient.put(`${API_BASE}/classes/${classId}/lecturers/${lecturerId}`, data);
        return res.json();
    },

    restoreClass: async (id) => {
        const res = await apiClient.post(`${API_BASE}/classes/${id}/restore`, {});
        return res.json();
    }
};