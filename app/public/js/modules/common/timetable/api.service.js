/**
 * Timetable API Service
 * Handles all API communications for schedule management
 */

const API_ENDPOINT = "/api/schedules";

/**
 * Build query parameters for schedule fetching
 */
const buildScheduleParams = (currentDate, filters) => {
    const canViewAll = (window.USER_ROLE === 'assistant' || window.IS_HEAD_LECTURER);
    
    const params = {
        month: currentDate.getMonth() + 1,
        year: currentDate.getFullYear(),
        includeInactive: "true",
        ...(canViewAll && { departmentId: 'all' }),
        ...(filters.classId && { classId: filters.classId }),
        ...(filters.courseCode && { courseCode: filters.courseCode }),
        ...(filters.lecturerId && { lecturerId: filters.lecturerId }),
    };
    
    return new URLSearchParams(params).toString();
};

/**
 * Filter schedules for standard lecturers (non-head, non-assistant)
 */
const filterSchedulesForLecturer = (data, cachedClasses) => {
    if (window.USER_ROLE !== 'lecturer' || window.IS_HEAD_LECTURER || !window.CURRENT_USER_ID) {
        return data;
    }
    
    const myId = String(window.CURRENT_USER_ID);
    
    return data.filter(sch => {
        let realTeacherId = null;

        // PRIORITY: Check for substitute teacher
        if (sch.lecturer_id) {
            realTeacherId = String(sch.lecturer_id);
        } 
        // Default: If no substitute -> Get homeroom teacher
        else {
            const classInfo = cachedClasses.find(c => String(c.class_id) === String(sch.class_id));
            if (classInfo && classInfo.lecturer_id) {
                realTeacherId = String(classInfo.lecturer_id);
            }
        }
        
        return (realTeacherId === myId);
    });
};

export const TimetableAPI = {
    /**
     * Fetch schedules from API with filters
     */
    fetchSchedules: async (currentDate, filters, cachedClasses) => {
        try {
            const params = buildScheduleParams(currentDate, filters);
            const res = await apiClient.get(`${API_ENDPOINT}?${params}`);
            const payload = await res.json();
            let data = payload.data || [];
            
            // Filter for standard lecturers
            data = filterSchedulesForLecturer(data, cachedClasses);
            
            return data;
        } catch (error) {
            console.error('Error fetching schedules:', error);
            throw error;
        }
    },

    /**
     * Create new schedule
     */
    createSchedule: async (payload) => {
        const res = await apiClient.post(API_ENDPOINT, payload);
        const data = await res.json();
        
        if (!res.ok) {
            const errorMsg = data.message || 'Failed to create schedule';
            throw new Error(errorMsg);
        }
        
        return data;
    },

    /**
     * Update existing schedule
     */
    updateSchedule: async (scheduleId, payload) => {
        const res = await apiClient.put(`${API_ENDPOINT}/${scheduleId}`, payload);
        const data = await res.json();
        
        if (!res.ok) {
            const errorMsg = data.message || 'Failed to update schedule';
            throw new Error(errorMsg);
        }
        
        return data;
    },

    /**
     * Delete schedule
     */
    deleteSchedule: async (scheduleId) => {
        const res = await apiClient.delete(`${API_ENDPOINT}/${scheduleId}`);
        const data = await res.json();
        
        if (!res.ok) {
            const errorMsg = data.message || 'Failed to delete schedule';
            throw new Error(errorMsg);
        }
        
        return data;
    },

    /**
     * Toggle schedule active status or cancel specific occurrence
     */
    toggleSchedule: async (scheduleId, isActive, cancelledDate = null) => {
        const body = {};

        if (cancelledDate) {
            body.cancelled_date = cancelledDate;
        } else if (isActive !== null && isActive !== undefined) {
            body.is_active = isActive;
        }

        const res = await apiClient.request(`${API_ENDPOINT}/${scheduleId}/cancel`, 'PATCH', body);
        const data = await res.json();
        
        if (!res.ok) {
            const errorMsg = data.message || 'Failed to toggle schedule';
            throw new Error(errorMsg);
        }
        
        return data;
    },

    /**
     * Edit single occurrence of recurring schedule
     */
    editSingleOccurrence: async (scheduleId, date, payload) => {
        const res = await apiClient.request(`${API_ENDPOINT}/${scheduleId}/occurrence/${date}`, 'PATCH', payload);
        const data = await res.json();
        
        if (!res.ok) {
            const errorMsg = data.message || 'Failed to edit occurrence';
            throw new Error(errorMsg);
        }
        
        return data;
    },

    /**
     * Delete single occurrence of recurring schedule
     */
    deleteSingleOccurrence: async (scheduleId, date) => {
        const res = await apiClient.delete(`${API_ENDPOINT}/${scheduleId}/occurrence/${date}`);
        const data = await res.json();
        
        if (!res.ok) {
            const errorMsg = data.message || 'Failed to delete occurrence';
            throw new Error(errorMsg);
        }
        
        return data;
    },

    /**
     * Fetch class options for dropdowns
     */
    fetchClasses: async () => {
        try {
            const res = await apiClient.get('/api/schedules/options/classes');
            const payload = await res.json();
            return payload.data || [];
        } catch (error) {
            console.error("Failed to load classes", error);
            throw error;
        }
    },

    /**
     * Fetch lecturer options for filters
     */
    fetchLecturers: async () => {
        try {
            const res = await apiClient.get('/api/schedules/options/lecturers');
            const payload = await res.json();
            return payload.data || [];
        } catch (error) {
            console.error('Error loading lecturers:', error);
            throw error;
        }
    },

    /**
     * Load lecturers for a specific class
     */
    loadClassLecturers: async (classId) => {
        try {
            const res = await apiClient.get(`/assistant/api/classes/${classId}/lecturers?activeOnly=true`);
            const payload = await res.json();
            
            if (!payload.success || !payload.data || !payload.data.lecturers) {
                return [];
            }
            
            // Sort: Primary first, then assistants
            const lecturers = payload.data.lecturers.sort((a, b) => {
                if (a.is_primary && !b.is_primary) return -1;
                if (!a.is_primary && b.is_primary) return 1;
                return 0;
            });
            
            return lecturers;
        } catch (error) {
            console.error('Error loading class lecturers:', error);
            throw error;
        }
    }
};