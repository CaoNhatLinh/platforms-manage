import { apiClient } from '@/features/auth/services/authService';

class AIService {
    async enhanceText({ text, platform, options }) {
        try {
            const response = await apiClient.post('/api/ai/enhance-text', {
                text,
                platform,
                options
            });
            return response.data.data;
        } catch (error) {
            console.error('[AI Service] Enhance text error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to enhance text. Please try again.';
            throw new Error(errorMessage);
        }
    }

    async generateHashtags({ text, platform, count = 10 }) {
        try {
            const response = await apiClient.post('/api/ai/generate-hashtags', {
                text,
                platform,
                count
            });
            return response.data.data;
        } catch (error) {
            console.error('[AI Service] Generate hashtags error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to generate hashtags. Please try again.';
            throw new Error(errorMessage);
        }
    }

    async suggestCaptions({ topic, platform }) {
        try {
            const response = await apiClient.post('/api/ai/suggest-captions', {
                topic,
                platform
            });
            return response.data.data;
        } catch (error) {
            console.error('[AI Service] Suggest captions error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to suggest captions. Please try again.';
            throw new Error(errorMessage);
        }
    }
}

export const aiService = new AIService();
