import { apiClient } from '@/modules/social/features/auth/services/authService';
import { logError } from '@/shared/utils/logger';

class NotificationsService {
    constructor() {
        this.baseUrl = '/api/notifications';
    }

    /**
     * Get unread notifications for the current user
     * @returns {Promise<Array>}
     */
    async getUnread() {
        try {
            const response = await apiClient.get(`${this.baseUrl}/unread`);
            return {
                success: response.data.success,
                data: response.data.data || [],
                message: response.data.message
            };
        } catch (error) {
            logError('Failed to fetch notifications', error);
            // Return empty array on error to prevent UI crash
            return { success: false, data: [], message: 'Failed to fetch notifications' };
        }
    }

    /**
     * Mark a single notification as read
     * @param {string} id 
     */
    async markAsRead(id) {
        try {
            await apiClient.patch(`${this.baseUrl}/${id}/read`);
            return true;
        } catch (error) {
            logError(`Failed to mark notification ${id} as read`, error);
            return false;
        }
    }

    /**
     * Mark all notifications as read for the user
     */
    async markAllAsRead() {
        try {
            await apiClient.patch(`${this.baseUrl}/read-all`);
            return true;
        } catch (error) {
            logError('Failed to mark all as read', error);
            return false;
        }
    }

    /**
     * Delete a notification permanently
     * @param {string} id 
     */
    async delete(id) {
        try {
            await apiClient.delete(`${this.baseUrl}/${id}`);
            return true;
        } catch (error) {
            logError(`Failed to delete notification ${id}`, error);
            return false;
        }
    }
}

export const notificationsService = new NotificationsService();
export default notificationsService;
