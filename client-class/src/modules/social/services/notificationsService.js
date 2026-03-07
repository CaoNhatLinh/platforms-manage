import { apiClient } from './authService';
import { logError } from '../utils/logger';
import { API } from '../api';

class NotificationsService {
    async getUnread() {
        try {
            const response = await apiClient.get(API.NOTIFICATIONS_UNREAD);
            return {
                success: response.data.success,
                data: response.data.data || [],
                message: response.data.message
            };
        } catch (error) {
            logError('Failed to fetch notifications', error);
            return { success: false, data: [], message: 'Failed to fetch notifications' };
        }
    }

    async markAsRead(id) {
        try {
            await apiClient.patch(API.NOTIFICATION_READ(id));
            return true;
        } catch (error) {
            logError(`Failed to mark notification ${id} as read`, error);
            return false;
        }
    }

    async markAllAsRead() {
        try {
            await apiClient.patch(API.NOTIFICATIONS_READ_ALL);
            return true;
        } catch (error) {
            logError('Failed to mark all as read', error);
            return false;
        }
    }

    async delete(id) {
        try {
            await apiClient.delete(API.NOTIFICATION(id));
            return true;
        } catch (error) {
            logError(`Failed to delete notification ${id}`, error);
            return false;
        }
    }
}

export const notificationsService = new NotificationsService();
export default notificationsService;
