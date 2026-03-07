import { ICachePort } from '@domain/ports/ICachePort';
import { ILogger } from '@domain/ports/ILogger';
import { ISocialAccountRepository } from '@domain/ports/ISocialAccountRepository';
import { IGeminiAdapter } from '@infrastructure/adapters/ai';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

import { BusinessContext } from '../../../domain/constants/ai.constants';

export interface IContentGenerationUseCase {
  generateHashtags(
    userId: string,
    content: string,
    platform: string,
    count: number,
    businessContext?: BusinessContext,
    requestId?: string
  ): Promise<string[]>;
  suggestCaptions(
    userId: string,
    topic: string,
    platform: string,
    businessContext?: BusinessContext
  ): Promise<string[]>;
}

export class ContentGenerationUseCase implements IContentGenerationUseCase {
  constructor(
    private readonly geminiAdapter: IGeminiAdapter,
    private readonly accountRepo: ISocialAccountRepository,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  /**
   * Generate hashtags với platform-specific rules
   */
  public async generateHashtags(
    userId: string,
    content: string,
    platform: string,
    count: number,
    businessContext?: BusinessContext,
    requestId?: string
  ): Promise<string[]> {
    this.logger.info('Generating hashtags', {
      userId,
      platform,
      metadata: { count },
    });

    const context = businessContext || (await this.populateBusinessContext(userId, platform));
    if (count < 1 || count > 30) {
      throw new ValidationError(
        {
          requestId: requestId || '',
          businessId: userId,
          platform: 'ai',
          action: 'generate_hashtags',
          metadata: { count, minAllowed: 1, maxAllowed: 30 },
        },
        'Count must be between 1 and 30'
      );
    }

    const cacheKey = `ai:hashtags:${this.hashString(content)}:${platform}:${count}`;
    const cached = await this.cache.get<string[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const result = await this.geminiAdapter.generateHashtags(content, platform, count, context);
    await this.cache.set(cacheKey, result, 1800000);

    return result;
  }

  /**
   * Suggest captions với tone variations
   */
  public async suggestCaptions(
    userId: string,
    topic: string,
    platform: string,
    businessContext?: BusinessContext
  ): Promise<string[]> {
    this.logger.info('Suggesting captions', { userId, platform });
    const context = businessContext || (await this.populateBusinessContext(userId, platform));
    const cacheKey = `ai:captions:${this.hashString(topic)}:${platform}`;
    const cached = await this.cache.get<string[]>(cacheKey);
    if (cached) {
      return cached;
    }

    const result = await this.geminiAdapter.suggestCaptions(topic, platform, context);
    await this.cache.set(cacheKey, result, 1800000);

    return result;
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
