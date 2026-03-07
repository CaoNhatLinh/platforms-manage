import { ICachePort } from '@domain/ports/ICachePort';
import { ILogger } from '@domain/ports/ILogger';
import { ISocialAccountRepository } from '@domain/ports/ISocialAccountRepository';
import { IGeminiAdapter } from '@infrastructure/adapters/ai';

import { BusinessContext, AIOptions } from '../../../domain/constants/ai.constants';

import { INTENT_RULES, detectIntent } from './AIUseCaseTypes';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface ITextEnhancementUseCase {
  enhanceText(
    userId: string,
    text: string,
    platform: 'facebook' | 'instagram' | 'google' | 'tiktok',
    businessContext?: BusinessContext,
    options?: AIOptions,
    requestId?: string
  ): Promise<string>;
  translateText(userId: string, text: string, targetLanguage: string, requestId?: string): Promise<string>;
}

export class TextEnhancementUseCase implements ITextEnhancementUseCase {
  constructor(
    private readonly geminiAdapter: IGeminiAdapter,
    private readonly accountRepo: ISocialAccountRepository,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  /**
   * Enhance/rewrite text với platform-specific optimization
   */
  public async enhanceText(
    userId: string,
    text: string,
    platform: 'facebook' | 'instagram' | 'google' | 'tiktok',
    businessContext?: BusinessContext,
    options?: AIOptions,
    requestId?: string
  ): Promise<string> {
    const context = businessContext || (await this.populateBusinessContext(userId, platform));

    this.logger.info('Enhancing text', {
      userId,
      platform,
      metadata: { length: text.length, hasBusinessContext: !!context },
    });

    if (text.length > 5000) {
      throw new ValidationError(
        {
          requestId: requestId || `req_${Date.now()}`,
          businessId: userId,
          platform: 'system',
          action: 'enhance_text',
          metadata: { textLength: text.length, maxLength: 5000 },
        },
        'Text exceeds maximum length of 5000 characters'
      );
    }

    const autoIntent = detectIntent(text);
    const finalOptions = { ...options };
    if (autoIntent && !options?.intent) {
      finalOptions.intent = autoIntent;
    }

    const cacheKey = `ai:enhance:${this.hashString(text)}:${platform}:${JSON.stringify(finalOptions)}`;
    if (!options?.regenerate) {
      const cached = await this.cache.get<string>(cacheKey);
      if (cached) {
        this.logger.info('Returning cached enhanced text', { userId, platform });
        return cached;
      }
    }

    try {
      const result = await this.geminiAdapter.enhanceText(
        text,
        platform,
        context,
        finalOptions,
        autoIntent ? INTENT_RULES[autoIntent] : undefined
      );
      await this.cache.set(cacheKey, result, 3600000);

      return result;
    } catch (error) {
      this.logger.error('Gemini enhanceText failed', {
        userId,
        platform,
        metadata: { error: (error as Error).message },
      });
      throw error;
    }
  }

  /**
   * Translate text content
   */
  public async translateText(
    userId: string,
    text: string,
    targetLanguage: string,
    requestId?: string
  ): Promise<string> {
    this.logger.info('Translating text', { userId, metadata: { targetLanguage } });

    if (!text) {
      throw new ValidationError(
        {
          requestId: requestId || `req_${Date.now()}`,
          businessId: userId,
          platform: 'system',
          action: 'translate_text',
          metadata: { targetLanguage, textProvided: !!text },
        },
        'Text is required for translation'
      );
    }

    if (text.length > 5000) {
      throw new ValidationError(
        {
          requestId: requestId || `req_${Date.now()}`,
          businessId: userId,
          platform: 'system',
          action: 'translate_text',
          metadata: { targetLanguage, textLength: text.length, maxLength: 5000 },
        },
        'Text exceeds maximum length of 5000 characters'
      );
    }

    try {
      return await this.geminiAdapter.translateText(text, targetLanguage);
    } catch (error) {
      this.logger.error('Translation failed', {
        userId,
        metadata: { error: (error as Error).message, targetLanguage },
      });
      throw error;
    }
  }

  /**
   * Logic V1: Auto populate business context from Social Accounts
   */
  private async populateBusinessContext(
    userId: string,
    platform?: string
  ): Promise<BusinessContext | undefined> {
    try {
      const accounts = await this.accountRepo.findByUserId(userId);
      const relevantAccounts = accounts.filter(
        (acc) => !platform || acc.provider?.toLowerCase().includes(platform.toLowerCase())
      );

      if (relevantAccounts.length === 0) {
        return undefined;
      }

      // Infer business type from account names/descriptions
      const accountNames = relevantAccounts.map((acc) => acc.name).join(' ');
      const businessType = this.inferBusinessType(accountNames);

      return {
        category: businessType,
        targetAudience: this.inferTargetAudience(businessType),
        specialties: this.inferSpecialties(businessType),
      };
    } catch (error) {
      this.logger.warn('Failed to populate business context', {
        userId,
        metadata: { error: (error as Error).message },
      });
      return undefined;
    }
  }

  private inferBusinessType(names: string): string {
    const lowerNames = names.toLowerCase();
    if (lowerNames.includes('restaurant') || lowerNames.includes('food')) {
      return 'Restaurant';
    }
    if (lowerNames.includes('coffee') || lowerNames.includes('cafe')) {
      return 'Coffee Shop';
    }
    if (lowerNames.includes('bakery') || lowerNames.includes('cake')) {
      return 'Bakery';
    }
    if (lowerNames.includes('bar') || lowerNames.includes('drink')) {
      return 'Bar';
    }
    if (lowerNames.includes('shop') || lowerNames.includes('store')) {
      return 'Retail';
    }
    return 'General Business';
  }

  private inferTargetAudience(category?: string): string {
    const audienceMap: Record<string, string> = {
      Restaurant: 'Food lovers and diners',
      'Coffee Shop': 'Coffee enthusiasts and remote workers',
      Bakery: 'Dessert lovers and gift shoppers',
      Bar: 'Social drinkers and night owls',
      Retail: 'Shoppers and product enthusiasts',
      Cafe: 'Coffee lovers and casual meetup seekers',
    };
    return category ? audienceMap[category] || 'General audience' : 'General audience';
  }

  private inferSpecialties(category?: string): string[] {
    const specialtyMap: Record<string, string[]> = {
      Restaurant: ['Dining', 'Cuisine', 'Atmosphere'],
      'Coffee Shop': ['Coffee', 'Pastries', 'Ambiance'],
      Bakery: ['Bread', 'Cakes', 'Pastries'],
      Bar: ['Cocktails', 'Drinks', 'Entertainment'],
      Cafe: ['Coffee', 'Light meals', 'Workspace'],
    };
    return category ? specialtyMap[category] || [] : [];
  }

  /**
   * Simple hash function for cache keys
   */
  private hashString(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }
}
