import { apiClient } from '@/features/auth/services/authService';
export const storiesService = {
    
    publishStories: async (payload) => {
        try {
            const response = await apiClient.post('/api/stories', payload);
            return response.data;
        } catch (error) {
            console.error('Error publishing stories:', error);
            throw error;
        }
    },
    
    getScheduledStories: async () => {
        try {
            const response = await apiClient.get('/api/stories/scheduled');
            return response.data.data;
        } catch (error) {
            console.error('Error fetching scheduled stories:', error);
            throw error;
        }
    },
    
    getStoryById: async (storyId) => {
        try {
            const response = await apiClient.get(`/api/stories/${storyId}`);
            return response.data.data;
        } catch (error) {
            console.error('Error fetching story details:', error);
            throw error;
        }
    },
    
    updateStory: async (storyId, updateData) => {
        try {
            const response = await apiClient.put(`/api/stories/${storyId}`, updateData);
            return response.data.data;
        } catch (error) {
            console.error('Error updating story:', error);
            throw error;
        }
    },
    
    updateStorySchedule: async (storyId, scheduledTime) => {
        try {
            const response = await apiClient.patch(`/api/stories/${storyId}/schedule`, { scheduledTime });
            return response.data.data;
        } catch (error) {
            console.error('Error updating story schedule:', error);
            throw error;
        }
    },
    
    deleteStory: async (storyId) => {
        try {
            
            const response = await apiClient.delete(`/api/stories/scheduled/${storyId}`);
            return response.data;
        } catch (error) {
            console.error('Error deleting story:', error);
            throw error;
        }
    }
};