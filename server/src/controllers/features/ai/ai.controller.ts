
import { Response } from 'express';

import { BusinessContext, AIOptions } from '../../../domain/constants/ai.constants';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';

interface IAIUseCase {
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
    aspectRatio?: '1:1' | '16:9' | '9:16',
    count?: number
  ): Promise<{ prompt: string; images: string[] }>;
  improveImagePrompt(
    userId: string,
    prompt: string,
    images?: string[]
  ): Promise<{ improvedPrompt: string }>;
  getRecommendedTimes(
    userId: string,
    platform: string,
    daysRange?: number
  ): Promise<
    { datetime: string; label: string; score?: number; source?: string; reasoning?: string }[]
  >;
  translateText(userId: string, text: string, targetLanguage: string): Promise<string>;
}

interface AIConfig {
  provider: string;
  model?: string;
  temperature?: number;
  defaultOptions?: AIOptions;
}

export class AIController extends BaseController {
  private useCase?: IAIUseCase;

  setUseCase(useCase: IAIUseCase): void {
    this.useCase = useCase;
  }
  public enhanceText = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { text, platform, businessContext, options } = req.body;
      if (!text || !platform) {
        this.sendBadRequest(res, 'Text and platform are required');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { originalText: text, enhancedText: text });
        return;
      }

      const enhanced = await this.useCase.enhanceText(
        userId,
        text,
        platform,
        businessContext,
        options
      );
      this.sendSuccess(res, { originalText: text, enhancedText: enhanced });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public generateHashtags = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { content, platform, count, businessContext } = req.body;
      if (!content || !platform) {
        this.sendBadRequest(res, 'Content and platform are required');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { hashtags: [] });
        return;
      }

      const hashtags = await this.useCase.generateHashtags(
        userId,
        content,
        platform,
        count || 5,
        businessContext
      );
      this.sendSuccess(res, { hashtags });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public suggestCaptions = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { topic, platform, businessContext } = req.body;
      if (!topic || !platform) {
        this.sendBadRequest(res, 'Topic and platform are required');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { captions: [] });
        return;
      }

      const captions = await this.useCase.suggestCaptions(userId, topic, platform, businessContext);
      this.sendSuccess(res, { captions });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getConfig = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { provider: 'gemini' });
        return;
      }

      const config = await this.useCase.getConfig(userId);
      this.sendSuccess(res, config);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public saveConfig = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const config = req.body;

      if (!this.useCase) {
        this.sendSuccess(res, { saved: true });
        return;
      }

      await this.useCase.saveConfig(userId, config);
      this.sendSuccess(res, { saved: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public generateImage = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { text, style, aspectRatio, seed } = req.body;
      if (!text) {
        this.sendBadRequest(res, 'Text/prompt is required');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { prompt: '', images: [], seed: 0 });
        return;
      }

      const result = await this.useCase.generateImage(userId, text, style, aspectRatio, seed);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getRecommendedTimes = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { platform, daysRange } = req.query;
      if (!platform || typeof platform !== 'string') {
        this.sendBadRequest(res, 'Platform is required');
        return;
      }
      const days = parseInt(daysRange as string) || 1;

      if (!this.useCase) {
        this.sendSuccess(res, { platform, daysRange: days, suggestions: [] });
        return;
      }
      const suggestions = await this.useCase.getRecommendedTimes(userId, platform, days);

      this.sendSuccess(res, {
        platform,
        daysRange: days,
        suggestions,
      });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public improveImagePrompt = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { prompt, images } = req.body;
      if (!prompt && (!images || images.length === 0)) {
        this.sendBadRequest(res, 'Prompt or images are required');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { improvedPrompt: prompt || '' });
        return;
      }

      const result = await this.useCase.improveImagePrompt(userId, prompt, images);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public translateText = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { text, targetLanguage } = req.body;
      if (!text || !targetLanguage) {
        this.sendBadRequest(res, 'Text and targetLanguage are required');
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { translatedText: text });
        return;
      }
      const translatedText = await this.useCase.translateText(userId, text, targetLanguage);
      this.sendSuccess(res, { translatedText });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}
export const aiController = new AIController();
