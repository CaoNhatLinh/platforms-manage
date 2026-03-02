import { apiClient } from '@/modules/social/features/auth/services/authService';
import { logError } from '@/shared/utils/logger';

class AIService {
    /**
     * Get AI configuration (default options)
     * @returns {Promise<{success: boolean, data: Object}>}
     */
    async getConfig() {
        try {
            const response = await apiClient.get('/api/ai/config');
            return {
                success: true,
                data: response.data.data || {}
            };
        } catch (error) {
            logError('[AI Service] Get config error:', error);
            return { success: false, data: {}, message: 'Failed to load AI config' };
        }
    }

    /**
     * Save AI configuration
     * @param {Object} config - Configuration to save
     * @returns {Promise<{success: boolean}>}
     */
    async saveConfig(config) {
        try {
            const response = await apiClient.post('/api/ai/config', config);
            return {
                success: response.data.success !== false,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Save config error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to save AI config';
            throw new Error(errorMessage);
        }
    }

    async enhanceText({ text, platform, options, regenerate = false }) {
        try {
            const response = await apiClient.post('/api/ai/enhance-text', {
                text,
                platform,
                options: {
                    ...options,
                    regenerate // Pass regenerate flag to bypass server cache
                }
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Enhance text error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to enhance text. Please try again.';
            throw new Error(errorMessage);
        }
    }

    async generateHashtags({ text, platform, count = 10 }) {
        try {
            const response = await apiClient.post('/api/ai/generate-hashtags', {
                content: text,
                platform,
                count
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Generate hashtags error:', error);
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
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Suggest captions error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to suggest captions. Please try again.';
            throw new Error(errorMessage);
        }
    }

    /**
     * Generate image using Stability AI
     * @param {Object} options - Generation options
     * @param {string} options.text - Image prompt/description
     * @param {string} options.style - Style preset (realistic, illustration, artistic, minimal)
     * @param {string} options.aspectRatio - Aspect ratio (1:1, 16:9, 9:16, 4:3, 3:4)
     * @param {number} options.seed - Optional seed for reproducibility
     * @returns {Promise<{prompt: string, images: string[], seed: number}>}
     */
    async generateImage({ text, style = 'realistic', aspectRatio = '1:1', seed }) {
        try {
            const response = await apiClient.post('/api/ai/generate-image', {
                text,
                style,
                aspectRatio,
                seed
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Generate image error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to generate image. Please try again.';
            throw new Error(errorMessage);
        }
    }

    /**
     * Improve image prompt - translate to English and optimize for image generation
     * @param {string} prompt - Original prompt in any language
     * @returns {Promise<{improvedPrompt: string}>}
     */
    async improveImagePrompt(prompt, images = []) {
        try {
            const response = await apiClient.post('/api/ai/improve-image-prompt', {
                prompt,
                images // Array of base64 strings
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Improve prompt error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to improve prompt. Please try again.';
            throw new Error(errorMessage);
        }
    }

    /**
     * Get AI recommended posting times
     * @param {string} platform - Platform name (facebook, instagram, tiktok, google)
     * @param {number} daysRange - Number of days to get suggestions for (default 3)
     * @returns {Promise<{suggestions: Array<{datetime: string, label: string}>}>}
     */
    async getRecommendedTimes(platform, daysRange = 3) {
        try {
            const response = await apiClient.get(`/api/ai/recommended-times?platform=${platform}&daysRange=${daysRange}`);
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Get recommended times error:', error);
            // Return empty suggestions on error (don't block UI)
            return { success: false, data: { suggestions: [], platform, daysRange }, message: 'Failed to get recommended times' };
        }
    }

    /**
     * Translate text to target language
     * @param {string} text - Original text
     * @param {string} targetLanguage - Target language name (e.g., 'English', 'Vietnamese')
     * @returns {Promise<{translatedText: string}>}
     */
    async translateText(text, targetLanguage) {
        try {
            const response = await apiClient.post('/api/ai/translate-text', {
                text,
                targetLanguage
            });
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Translate text error:', error);
            const errorMessage = error.response?.data?.message || 'Failed to translate text. Please try again.';
            throw new Error(errorMessage);
        }
    }
}

export const aiService = new AIService();
