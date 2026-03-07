import { ILogger } from '@domain/ports/ILogger';
import { IGeminiAdapter } from '@infrastructure/adapters/ai';
import { StabilityAdapter } from '@infrastructure/adapters/ai/StabilityAdapter';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

export interface IImageGenerationUseCase {
  generateImage(
    userId: string,
    text: string,
    style?: 'realistic' | 'illustration' | 'artistic' | 'minimal',
    aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4',
    seed?: number,
    requestId?: string
  ): Promise<{ prompt: string; images: string[]; seed: number }>;
  improveImagePrompt(
    userId: string,
    prompt: string,
    images?: string[]
  ): Promise<{ improvedPrompt: string }>;
}

export class ImageGenerationUseCase implements IImageGenerationUseCase {
  private readonly stabilityAdapter: StabilityAdapter;

  constructor(
    private readonly geminiAdapter: IGeminiAdapter,
    private readonly logger: ILogger
  ) {
    this.stabilityAdapter = new StabilityAdapter(logger);
  }

  /**
   * Generate image using Stability AI
   * Supports seed for reproducibility and aspect ratio control
   */
  public async generateImage(
    userId: string,
    text: string,
    style: 'realistic' | 'illustration' | 'artistic' | 'minimal' = 'realistic',
    aspectRatio: '1:1' | '16:9' | '9:16' | '4:3' | '3:4' = '1:1',
    seed?: number,
    requestId?: string
  ): Promise<{ prompt: string; images: string[]; seed: number }> {
    this.logger.info('Generating image with Stability AI', {
      userId,
      metadata: { style, aspectRatio, hasSeed: seed !== undefined },
    });

    if (!this.stabilityAdapter.isConfigured()) {
      throw new DomainError({
        code: ErrorCode.INTERNAL_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: 'Stability AI API key not configured. Please add STABILITY_API_KEY to environment.',
        context: {
          requestId: requestId || '',
          businessId: userId,
          platform: 'ai',
          action: 'generate_image',
          metadata: { service: 'stability_ai', configured: false },
        },
        isRecoverable: false,
      });
    }

    let actualPrompt = text;
    try {
      actualPrompt = await this.geminiAdapter.improveImagePrompt(text);
      this.logger.info('Auto-translated prompt for Stability AI', {
        userId,
        metadata: { original: text, improved: actualPrompt },
      });
    } catch (error) {
      this.logger.warn('Failed to auto-translate prompt, using original', {
        metadata: { error },
      });
    }

    const result = await this.stabilityAdapter.generateImage({
      prompt: actualPrompt,
      style,
      aspectRatio,
      seed,
    });

    return {
      prompt: actualPrompt,
      images: result.images,
      seed: result.seed,
    };
  }

  /**
   * Improve image prompt - translate to English and optimize for image generation
   * Sử dụng Gemini để cải thiện prompt trước khi gửi đến Stability AI
   */
  public async improveImagePrompt(
    userId: string,
    prompt: string,
    images?: string[]
  ): Promise<{ improvedPrompt: string }> {
    this.logger.info('Improving image prompt', {
      userId,
      metadata: { originalLength: prompt?.length || 0, hasImages: !!images?.length },
    });

    try {
      const improvedPrompt = await this.geminiAdapter.improveImagePrompt(prompt);
      return { improvedPrompt };
    } catch (error) {
      this.logger.error('Failed to improve image prompt', {
        userId,
        metadata: { error: (error as Error).message },
      });
      // Return original prompt if improvement fails
      return { improvedPrompt: prompt };
    }
  }
}
