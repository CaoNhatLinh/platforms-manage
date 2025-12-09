import { GoogleGenerativeAI } from '@google/generative-ai';
import {
    AI_PROMPTS,
    AI_CONFIG,
    LANGUAGE_PATTERNS,
    AI_ERROR_MESSAGES,
    AIOptions,
    BusinessContext
} from '../../constants/ai.constants';
import { GEMINI_WORKER } from '../../constants/api.constants';
import { INTENT_KEYWORDS, INTENT_RULES, IntentType } from '../../constants/ai.intent.constants';
import { SocialAccountsRepository } from '../../repositories/socialAccounts.repository';
import { UserSettingsRepository } from '../../repositories/userSettings.repository';

class GeminiService {
    private socialAccountsRepo: SocialAccountsRepository;
    private userSettingsRepo: UserSettingsRepository;

    constructor() {
        this.socialAccountsRepo = new SocialAccountsRepository();
        this.userSettingsRepo = new UserSettingsRepository();
    }

    private async callWorkerAPI(endpoint: string, method: string = 'GET', body?: any): Promise<any> {
        const url = `${GEMINI_WORKER.BASE_URL}${endpoint}`;

        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'X-Worker-Secret': GEMINI_WORKER.SECRET
        };

        const options: RequestInit = {
            method,
            headers
        };

        if (body) {
            options.body = JSON.stringify(body);
        }

        const response = await fetch(url, options);

        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorPayload = errorData?.error ?? errorData;
            const errorMessage = typeof errorPayload === 'string'
                ? errorPayload
                : JSON.stringify(errorPayload || {});
            throw new Error(errorMessage || `Worker API Error: ${response.status}`);
        }

        return response.json();
    }

    async generateContent(prompt: string): Promise<string> {
        try {
            const data = await this.callWorkerAPI(
                `/v1/models/${AI_CONFIG.MODEL_NAME}:generateContent`,
                'POST',
                {
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: {
                        temperature: AI_CONFIG.TEMPERATURE,
                        maxOutputTokens: AI_CONFIG.MAX_OUTPUT_TOKENS,
                    }
                }
            );

            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) {
                throw new Error(AI_ERROR_MESSAGES.GENERATION_FAILED);
            }

            return text.trim();
        } catch (error: any) {
            console.error('Generate Content Error:', error.message);
            const message = error?.message || 'Unknown Gemini error';
            if (message.includes('RESOURCE_EXHAUSTED') || message.includes('Quota exceeded')) {
                const quotaErr: any = new Error(message);
                quotaErr.status = 429;
                throw quotaErr;
            }
            throw error;
        }
    }

    private detectLanguage(text: string): 'Vietnamese' | 'English' | 'auto' {
        if (LANGUAGE_PATTERNS.VIETNAMESE.test(text)) {
            return 'Vietnamese';
        }
        if (LANGUAGE_PATTERNS.ENGLISH.test(text)) {
            return 'English';
        }
        return 'auto';
    }

    private classifyIntentByKeywords(text: string): IntentType {
        const lowerText = text.toLowerCase();

        for (const [intent, keywords] of Object.entries(INTENT_KEYWORDS)) {
            if (intent === 'PRODUCT_SERVICE_PROMO') continue;

            if (keywords.some(keyword => lowerText.includes(keyword))) {
                return intent as IntentType;
            }
        }

        return 'PRODUCT_SERVICE_PROMO';
    }

    async getBusinessContext(userId: string, platform?: string): Promise<BusinessContext | undefined> {
        try {
            const accounts = await this.socialAccountsRepo.getSocialAccountsByUserId(userId);

            if (!accounts || accounts.length === 0) {
                return undefined;
            }

            let targetAccount;
            if (platform && platform !== 'original') {
                const providerMap: Record<string, string> = {
                    facebook: 'facebook_page',
                    instagram: 'instagram_business',
                    google: 'google_business'
                };
                targetAccount = accounts.find((acc: any) => acc.provider === providerMap[platform]);
            }

            if (!targetAccount) targetAccount = accounts[0];
            if (!targetAccount) return undefined;

            return {
                businessName: targetAccount.name,
                category: targetAccount.category || targetAccount.metadata?.category,
                brandVoice: 'friendly',
                targetAudience: this.inferTargetAudience(targetAccount.category),
                specialties: this.inferSpecialties(targetAccount.category),
            };
        } catch (error) {
            console.error('Error getting business context:', error);
            return undefined;
        }
    }

    private inferTargetAudience(category?: string): string {
        const audienceMap: Record<string, string> = {
            'Restaurant': 'Food lovers and diners',
            'Coffee Shop': 'Coffee enthusiasts and remote workers',
            'Bakery': 'Dessert lovers and gift shoppers',
            'Bar': 'Social drinkers and night owls',
            'Retail': 'Shoppers and product enthusiasts',
            'Cafe': 'Coffee lovers and casual meetup seekers'
        };
        return category ? (audienceMap[category] || 'General audience') : 'General audience';
    }

    private inferSpecialties(category?: string): string[] {
        const specialtyMap: Record<string, string[]> = {
            'Restaurant': ['Dining', 'Cuisine', 'Atmosphere'],
            'Coffee Shop': ['Coffee', 'Pastries', 'Ambiance'],
            'Bakery': ['Bread', 'Cakes', 'Pastries'],
            'Bar': ['Cocktails', 'Drinks', 'Entertainment'],
            'Cafe': ['Coffee', 'Light meals', 'Workspace']
        };
        return category ? (specialtyMap[category] || []) : [];
    }

    async enhancePostText(params: {
        text: string;
        platform: 'facebook' | 'instagram' | 'google';
        userId: string;
        options?: AIOptions;
    }): Promise<string> {
        const { text, platform, userId, options } = params;

        if (!text || text.trim().length === 0) throw new Error(AI_ERROR_MESSAGES.EMPTY_TEXT);
        if (text.length > 5000) throw new Error(AI_ERROR_MESSAGES.TEXT_TOO_LONG);

        try {
            const businessContext = await this.getBusinessContext(userId, platform);
            const detectedLanguage = this.detectLanguage(text);
            const autoIntent = this.classifyIntentByKeywords(text);
            const intentRules = INTENT_RULES[autoIntent];
            console.log(`[AI] Intent: ${autoIntent}, Model: ${AI_CONFIG.MODEL_NAME}`);

            const prompt = AI_PROMPTS.ENHANCE_POST({
                text,
                platform,
                businessContext,
                options,
                detectedLanguage,
                autoIntent,
                intentRules
            });

            const enhancedText = await this.generateContent(prompt);

            if (!enhancedText) throw new Error(AI_ERROR_MESSAGES.GENERATION_FAILED);

            return enhancedText;

        } catch (error: any) {
            console.error('[AI] Enhancement error:', error);

            if (error.message?.includes('429') || error.status === 429) {
                throw new Error('Quota exceeded. Please try again later.');
            }
            if (error.message === AI_ERROR_MESSAGES.API_TIMEOUT) throw error;

            throw error;
        }
    }

    async generateHashtags(params: {
        text: string;
        platform: string;
        userId: string;
        count?: number;
    }): Promise<string[]> {
        const { text, platform, userId, count = 10 } = params;

        try {
            const businessContext = await this.getBusinessContext(userId, platform);

            const prompt = AI_PROMPTS.GENERATE_HASHTAGS({
                text,
                platform,
                businessContext,
                count
            });

            const hashtagsText = await this.generateContent(prompt);

            return hashtagsText
                .split(',')
                .map((tag: string) => tag.trim())
                .filter((tag: string) => tag.length > 0)
                .map((tag: string) => tag.startsWith('#') ? tag : `#${tag}`)
                .slice(0, count);
        } catch (error) {
            console.error('[AI] Hashtag generation error:', error);
            throw new Error(AI_ERROR_MESSAGES.GENERATION_FAILED);
        }
    }

    async suggestCaptions(params: {
        topic: string;
        platform: string;
        userId: string;
    }): Promise<string[]> {
        const { topic, platform, userId } = params;

        try {
            const businessContext = await this.getBusinessContext(userId, platform);

            const prompt = AI_PROMPTS.SUGGEST_CAPTIONS({
                topic,
                platform,
                businessContext
            });

            const captionsText = await this.generateContent(prompt);

            return captionsText
                .split(/\d+\.\s+/)
                .map((c: string) => c.trim())
                .filter((c: string) => c.length > 0)
                .slice(0, 3);
        } catch (error) {
            console.error('[AI] Caption suggestion error:', error);
            throw new Error(AI_ERROR_MESSAGES.GENERATION_FAILED);
        }
    }
}

export const geminiService = new GeminiService();
