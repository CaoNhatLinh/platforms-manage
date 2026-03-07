import { SUPPORTED_PLATFORMS, isValidPlatform, PlatformName } from '../../../constants';
import { BusinessContext, AIOptions } from '../../../domain/constants/ai.constants';
import { detectIntent, INTENT_RULES } from '../../../domain/constants/ai.intent.constants';
import { UserId, Post } from '../../../domain/entities/Post';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository, HourlyEngagementStats } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import {
  IGeminiAdapter,
  EngagementDataForAI,
  RecommendedTimeSlot,
  StabilityAdapter,
  ImageGenerationOptions,
} from '../../../infrastructure/adapters/ai';
import { SocialAccount } from '../../../types';

import { IAIConfigUseCase, AIConfigUseCase } from './AIConfigUseCase';
import { AIConfig } from './AIUseCaseTypes';
import { IContentGenerationUseCase, ContentGenerationUseCase } from './ContentGenerationUseCase';
import { IImageGenerationUseCase, ImageGenerationUseCase } from './ImageGenerationUseCase';
import {
  IPostingTimeRecommendationUseCase,
  PostingTimeRecommendationUseCase,
} from './PostingTimeRecommendationUseCase';
import { ITextEnhancementUseCase, TextEnhancementUseCase } from './TextEnhancementUseCase';

export interface IAIUseCase {
  enhanceText(
    userId: string,
    text: string,
    platform: 'facebook' | 'instagram' | 'google' | 'tiktok',
    businessContext?: BusinessContext,
    options?: AIOptions
  ): Promise<string>;
  generateHashtags(
    userId: string,
    content: string,
    platform: string,
    count: number,
    businessContext?: BusinessContext
  ): Promise<string[]>;
  suggestCaptions(
    userId: string,
    topic: string,
    platform: string,
    businessContext?: BusinessContext
  ): Promise<string[]>;
  getConfig(userId: string): Promise<AIConfig>;
  saveConfig(userId: string, config: Partial<AIConfig>): Promise<void>;
  generateImage(
    userId: string,
    text: string,
    style?: 'realistic' | 'illustration' | 'artistic' | 'minimal',
    aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4',
    seed?: number
  ): Promise<{ prompt: string; images: string[]; seed: number }>;
  improveImagePrompt(
    userId: string,
    prompt: string,
    images?: string[]
  ): Promise<{ improvedPrompt: string }>;
  translateText(userId: string, text: string, targetLanguage: string): Promise<string>;
  getRecommendedTimes(
    userId: string,
    platform: string,
    daysRange?: number
  ): Promise<
    { datetime: string; label: string; score?: number; source?: string; reasoning?: string }[]
  >;
}

export class AIUseCase implements IAIUseCase {
  private readonly textEnhancementUseCase: ITextEnhancementUseCase;
  private readonly contentGenerationUseCase: IContentGenerationUseCase;
  private readonly imageGenerationUseCase: IImageGenerationUseCase;
  private readonly aiConfigUseCase: IAIConfigUseCase;
  private readonly postingTimeRecommendationUseCase: IPostingTimeRecommendationUseCase;

  constructor(
    private readonly geminiAdapter: IGeminiAdapter,
    private readonly accountRepo: ISocialAccountRepository,
    private readonly postRepo: IPostRepository,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {
    this.textEnhancementUseCase = new TextEnhancementUseCase(
      geminiAdapter,
      accountRepo,
      cache,
      logger
    );

    this.contentGenerationUseCase = new ContentGenerationUseCase(
      geminiAdapter,
      accountRepo,
      cache,
      logger
    );

    this.imageGenerationUseCase = new ImageGenerationUseCase(geminiAdapter, logger);

    this.aiConfigUseCase = new AIConfigUseCase(logger);

    this.postingTimeRecommendationUseCase = new PostingTimeRecommendationUseCase(
      geminiAdapter,
      accountRepo,
      postRepo,
      logger
    );
  }

  public async enhanceText(
    userId: string,
    text: string,
    platform: 'facebook' | 'instagram' | 'google' | 'tiktok',
    businessContext?: BusinessContext,
    options?: AIOptions
  ): Promise<string> {
    return this.textEnhancementUseCase.enhanceText(
      userId,
      text,
      platform,
      businessContext,
      options
    );
  }

  public async generateHashtags(
    userId: string,
    content: string,
    platform: string,
    count: number,
    businessContext?: BusinessContext
  ): Promise<string[]> {
    return this.contentGenerationUseCase.generateHashtags(
      userId,
      content,
      platform,
      count,
      businessContext
    );
  }

  public async suggestCaptions(
    userId: string,
    topic: string,
    platform: string,
    businessContext?: BusinessContext
  ): Promise<string[]> {
    return this.contentGenerationUseCase.suggestCaptions(userId, topic, platform, businessContext);
  }

  public async getConfig(userId: string): Promise<AIConfig> {
    return this.aiConfigUseCase.getConfig(userId);
  }

  public async saveConfig(userId: string, config: Partial<AIConfig>): Promise<void> {
    return this.aiConfigUseCase.saveConfig(userId, config);
  }

  public async generateImage(
    userId: string,
    text: string,
    style?: 'realistic' | 'illustration' | 'artistic' | 'minimal',
    aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4',
    seed?: number
  ): Promise<{ prompt: string; images: string[]; seed: number }> {
    return this.imageGenerationUseCase.generateImage(userId, text, style, aspectRatio, seed);
  }

  public async improveImagePrompt(
    userId: string,
    prompt: string,
    images?: string[]
  ): Promise<{ improvedPrompt: string }> {
    return this.imageGenerationUseCase.improveImagePrompt(userId, prompt, images);
  }

  public async translateText(
    userId: string,
    text: string,
    targetLanguage: string
  ): Promise<string> {
    return this.textEnhancementUseCase.translateText(userId, text, targetLanguage);
  }

  public async getRecommendedTimes(
    userId: string,
    platform: string,
    daysRange?: number
  ): Promise<
    { datetime: string; label: string; score?: number; source?: string; reasoning?: string }[]
  > {
    return this.postingTimeRecommendationUseCase.getRecommendedTimes(userId, platform, daysRange);
  }
}
