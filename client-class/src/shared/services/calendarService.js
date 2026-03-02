import { apiClient } from '@/modules/social/features/auth/services/authService';
import { logError } from '@/shared/utils/logger';

export const calendarService = {

    /**
     * Get calendar events
     * @param {number} month - Month (1-12)
     * @param {number} year - Year
     * @param {Object} options - Options
     * @param {boolean} options.includePublished - Include published posts
     * @param {boolean} options.includeScheduled - Include scheduled posts
     * @param {Date} options.startDate - Start date (for week view optimization)
     * @param {Date} options.endDate - End date (for week view optimization)
     * @param {string[]} options.accountIds - Filter by account IDs
     * @param {string} options.platform - Filter by platform
     * @param {string} options.search - Search query
     * @param {AbortSignal} signal - AbortSignal for cancelling request
     */
    getCalendarEvents: async (month, year, options = {}, signal) => {
        try {
            const {
                includePublished = true,
                includeScheduled = true,
                startDate,
                endDate,
                accountIds,
                platform,
                search
            } = options;

            const params = {
                month,
                year,
                includePublished,
                includeScheduled
            };

            // Add date range if provided (for week view optimization)
            if (startDate && endDate) {
                params.startDate = startDate.toISOString();
                params.endDate = endDate.toISOString();
            }

            // Add filter params
            if (accountIds && accountIds.length > 0) {
                params.accountIds = accountIds.join(',');
            }
            if (platform) {
                params.platform = platform;
            }
            if (search && search.trim()) {
                params.search = search.trim();
            }

            const response = await apiClient.get('/api/calendar', {
                params,
                signal // Pass AbortSignal to axios
            });


            const events = (response.data.data?.events || []).map(event => ({
                ...event,
                scheduledTime: event.scheduledTime ? new Date(event.scheduledTime) : null,
                publishedAt: event.publishedAt ? new Date(event.publishedAt) : null
            }));

            return {
                success: response.data.success,
                data: events,
                meta: response.data.data?.meta || {},
                message: response.data.message
            };
        } catch (error) {
            logError('Error fetching calendar events', error);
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
            logError('Error fetching events for date', error);
            throw error;
        }
    }
};
