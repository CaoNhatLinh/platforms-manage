import { apiClient } from './authService';
import { logError } from '../utils/logger';
import { API } from '../api';

const parseDateFields = (event) => ({
    ...event,
    scheduledTime: event.scheduledTime ? new Date(event.scheduledTime) : null,
    publishedAt: event.publishedAt ? new Date(event.publishedAt) : null,
});

const calendarService = {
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

            if (startDate && endDate) {
                params.startDate = startDate.toISOString();
                params.endDate = endDate.toISOString();
            }

            if (accountIds && accountIds.length > 0) {
                params.accountIds = accountIds.join(',');
            }
            if (platform) {
                params.platform = platform;
            }
            if (search && search.trim()) {
                params.search = search.trim();
            }

            const response = await apiClient.get(API.CALENDAR, {
                params,
                signal
            });

            const events = (response.data.data?.events || []).map(parseDateFields);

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
    },
};

export { calendarService };
