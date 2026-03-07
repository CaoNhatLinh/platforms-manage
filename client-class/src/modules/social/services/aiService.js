import { apiClient } from './authService';
import { logError } from '../utils/logger';
import { API } from '../api';

const DEFAULT_HASHTAG_COUNT = 10;
const DEFAULT_DAYS_RANGE = 3;

class AIService {
    async getConfig() {
        try {
            const response = await apiClient.get(API.AI_CONFIG);
            return {
                success: true,
                data: response.data.data || {}
            };
        } catch (error) {
            logError('[AI Service] Get config error:', error);
            return { success: false, data: {}, message: 'Failed to load AI config' };
        }
    }

    async saveConfig(config) {
        try {
            const response = await apiClient.post(API.AI_CONFIG, config);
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
            const response = await apiClient.post(API.AI_ENHANCE_TEXT, {
                text,
                platform,
                options: {
                    ...options,
                    regenerate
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

    async generateHashtags({ text, platform, count = DEFAULT_HASHTAG_COUNT }) {
        try {
            const response = await apiClient.post(API.AI_GENERATE_HASHTAGS, {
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
            const response = await apiClient.post(API.AI_SUGGEST_CAPTIONS, {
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

    async generateImage({ text, style = 'realistic', aspectRatio = '1:1', seed }) {
        try {
            const response = await apiClient.post(API.AI_GENERATE_IMAGE, {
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

    async improveImagePrompt(prompt, images = []) {
        try {
            const response = await apiClient.post(API.AI_IMPROVE_IMAGE_PROMPT, {
                prompt,
                images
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

    async getRecommendedTimes(platform, daysRange = DEFAULT_DAYS_RANGE) {
        try {
            const response = await apiClient.get(API.AI_RECOMMENDED_TIMES(platform, daysRange));
            return {
                success: response.data.success,
                data: response.data.data,
                message: response.data.message
            };
        } catch (error) {
            logError('[AI Service] Get recommended times error:', error);
            return { success: false, data: { suggestions: [], platform, daysRange }, message: 'Failed to get recommended times' };
        }
    }

    async translateText(text, targetLanguage) {
        try {
            const response = await apiClient.post(API.AI_TRANSLATE_TEXT, {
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
