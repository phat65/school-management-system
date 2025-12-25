/**
 * Timetable API Service
 * Handles all API communications for schedule management
 */

import { requestJson } from './utils.js';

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
            const payload = await requestJson(`${API_ENDPOINT}?${params}`);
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
        return requestJson(API_ENDPOINT, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
    },

    /**
     * Update existing schedule
     */
    updateSchedule: async (scheduleId, payload) => {
        return requestJson(`${API_ENDPOINT}/${scheduleId}`, {
            method: "PUT",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
    },

    /**
     * Delete schedule
     */
    deleteSchedule: async (scheduleId) => {
        return requestJson(`${API_ENDPOINT}/${scheduleId}`, {
            method: "DELETE"
        });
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

        return requestJson(`${API_ENDPOINT}/${scheduleId}/cancel`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(body),
        });
    },

    /**
     * Edit single occurrence of recurring schedule
     */
    editSingleOccurrence: async (scheduleId, date, payload) => {
        return requestJson(`${API_ENDPOINT}/${scheduleId}/occurrence/${date}`, {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload),
        });
    },

    /**
     * Delete single occurrence of recurring schedule
     */
    deleteSingleOccurrence: async (scheduleId, date) => {
        return requestJson(`${API_ENDPOINT}/${scheduleId}/occurrence/${date}`, {
            method: "DELETE"
        });
    },

    /**
     * Fetch class options for dropdowns
     */
    fetchClasses: async () => {
        try {
            const payload = await requestJson('/api/schedules/options/classes');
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
            const payload = await requestJson('/api/schedules/options/lecturers');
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
            const response = await fetch(`/assistant/api/classes/${classId}/lecturers`);
            const payload = await response.json();
            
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