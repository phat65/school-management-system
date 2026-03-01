const API_BASE = '/assistant/api';

export const AcademicService = {
    // --- SEMESTERS ---
    getSemesters: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/semesters?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch semesters');
        return data;
    },

    getSemesterById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/semesters/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch semester');
        return data;
    },

    createSemester: async (data) => {
        const res = await apiClient.post(`${API_BASE}/semesters`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to create semester');
        return result;
    },

    updateSemester: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/semesters/${id}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update semester');
        return result;
    },

    deleteSemester: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/semesters/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete semester');
        return data;
    },

    restoreSemester: async (id) => {
        const res = await apiClient.post(`${API_BASE}/semesters/${id}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore semester');
        return data;
    },

    // --- COURSES ---
    getCourses: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/courses?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch courses');
        return data;
    },

    getCourseById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/courses/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch course');
        return data;
    },

    createCourse: async (data) => {
        const res = await apiClient.post(`${API_BASE}/courses`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to create course');
        return result;
    },

    updateCourse: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/courses/${id}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update course');
        return result;
    },

    deleteCourse: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/courses/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete course');
        return data;
    },

    restoreCourse: async (id) => {
        const res = await apiClient.post(`${API_BASE}/courses/${id}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore course');
        return data;
    },

    // --- CLASSES ---
    getClasses: async (params) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/classes?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch classes');
        return data;
    },

    getClassById: async (id) => {
        const res = await apiClient.get(`${API_BASE}/classes/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch class');
        return data;
    },

    createClass: async (data) => {
        const res = await apiClient.post(`${API_BASE}/classes`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to create class');
        return result;
    },

    updateClass: async (id, data) => {
        const res = await apiClient.put(`${API_BASE}/classes/${id}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update class');
        return result;
    },

    deleteClass: async (id) => {
        const res = await apiClient.delete(`${API_BASE}/classes/${id}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to delete class');
        return data;
    },

    // ---STUDENTS IN CLASS ---
    getClassStudents: async (classId) => {
        const res = await apiClient.get(`${API_BASE}/classes/${classId}/students`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch class students');
        return data;
    },

    addStudentsToClass: async (classId, data) => {
        const res = await apiClient.post(`${API_BASE}/classes/${classId}/students`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to add students to class');
        return result;
    },

    removeStudentFromClass: async (classId, studentId) => {
        const res = await apiClient.delete(`${API_BASE}/classes/${classId}/students/${studentId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to remove student from class');
        return data;
    },

    updateEnrollmentType: async (classId, studentId, data) => {
        const res = await apiClient.put(`${API_BASE}/classes/${classId}/students/${studentId}/enrollment`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update enrollment');
        return result;
    },

    getAvailableStudents: async (params = {}) => {
        const query = new URLSearchParams(params).toString();
        const res = await apiClient.get(`${API_BASE}/students/available?${query}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to fetch available students');
        return data;
    },

    // --- LECTURERS ---
    getLecturersForSelect: async () => {
        try {
            const res = await apiClient.get(`${API_BASE}/lecturers/available?limit=1000&is_active=true`);
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch lecturers');
            return data;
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
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch majors');
            return data;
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
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch available lecturers');
            return data;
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
            const data = await res.json();
            if (!res.ok) throw new Error(data.message || 'Failed to fetch class lecturers');
            return data;
        } catch (e) {
            console.error('Error fetching class lecturers:', e);
            return { data: [] };
        }
    },

    addLecturerToClass: async (classId, data) => {
        const res = await apiClient.post(`${API_BASE}/classes/${classId}/lecturers`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to add lecturer to class');
        return result;
    },

    removeLecturerFromClass: async (classId, lecturerId) => {
        const res = await apiClient.delete(`${API_BASE}/classes/${classId}/lecturers/${lecturerId}`);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to remove lecturer from class');
        return data;
    },

    restoreLecturerToClass: async (classId, lecturerId) => {
        const res = await apiClient.put(`${API_BASE}/classes/${classId}/lecturers/${lecturerId}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore lecturer to class');
        return data;
    },

    updateClassLecturer: async (classId, lecturerId, data) => {
        const res = await apiClient.put(`${API_BASE}/classes/${classId}/lecturers/${lecturerId}`, data);
        const result = await res.json();
        if (!res.ok) throw new Error(result.message || 'Failed to update class lecturer');
        return result;
    },

    restoreClass: async (id) => {
        const res = await apiClient.post(`${API_BASE}/classes/${id}/restore`, {});
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Failed to restore class');
        return data;
    }
};