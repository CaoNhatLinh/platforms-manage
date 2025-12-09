import { apiClient } from '@/features/auth/services/authService';

export const calendarService = {
    
    getCalendarEvents: async (month, year, options = {}) => {
        try {
            const { includePublished = true, includeScheduled = true } = options;

            const params = {
                month,
                year,
                includePublished,
                includeScheduled
            };

            const response = await apiClient.get('/api/calendar', { params });

            
            const events = (response.data.data?.events || []).map(event => ({
                ...event,
                scheduledTime: event.scheduledTime ? new Date(event.scheduledTime) : null,
                publishedAt: event.publishedAt ? new Date(event.publishedAt) : null
            }));

            return {
                events,
                meta: response.data.data?.meta || {}
            };
        } catch (error) {
            console.error('Error fetching calendar events:', error);
            throw error;
        }
    },

    
    getEventsForDate: async (date) => {
        try {
            const month = date.getMonth() + 1;
            const year = date.getFullYear();

            const { events } = await calendarService.getCalendarEvents(month, year);

            
            const targetDate = date.toDateString();
            return events.filter(event => {
                const eventDate = event.scheduledTime || event.publishedAt;
                return eventDate && new Date(eventDate).toDateString() === targetDate;
            });
        } catch (error) {
            console.error('Error fetching events for date:', error);
            throw error;
        }
    }
};