import { config } from '@config/app.config';
import { ILogger } from '@domain/ports/ILogger';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors';

/**
 * Configuration options for image generation
 */
export interface ImageGenerationOptions {
  prompt: string;
  style?: 'realistic' | 'illustration' | 'artistic' | 'minimal';
  aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
  seed?: number;
  negativePrompt?: string;
  image?: any; // Buffer, Blob, or file path
  strength?: number; // 0.0 to 1.0 (default 0.7)
}

/**
 * Result from image generation
 */
export interface ImageGenerationResult {
  images: string[]; // Base64 data URLs
  seed: number;
  prompt: string;
}

/**
 * StabilityAdapter - Infrastructure adapter for Stability AI image generation
 *
 * Uses Stability AI's REST API for text-to-image generation.
 * Supports:
 * - Multiple aspect ratios
 * - Seed for reproducibility
 * - Style presets via prompt enhancement
 * - Negative prompts
 */
export class StabilityAdapter {
  private readonly apiKey: string;
  private readonly baseUrl = 'https://api.stability.ai';
  private readonly logger: ILogger;

  constructor(logger: ILogger) {
    this.apiKey = config.stabilityApiKey || '';
    this.logger = logger;
  }

  /**
   * Check if Stability AI is configured
   */
  public isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  /**
   * Generate image using Stability AI (Stable Diffusion 3)
   */
  public async generateImage(options: ImageGenerationOptions): Promise<ImageGenerationResult> {
    if (!this.isConfigured()) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: '',
          platform: 'stability',
          action: 'generate_image',
          metadata: { prompt: options.prompt.substring(0, 100) },
        },
        'Stability AI API key not configured'
      );
    }

    const seed = options.seed ?? Math.floor(Math.random() * 4294967295);

    this.logger.info('Sending request to Stability AI', {
      action: 'stability_generate_req',
      metadata: {
        prompt: options.prompt,
        hasImage: !!options.image,
        mode: options.image ? 'img2img' : 'txt2img',
      },
    });

    try {
      let response;

      // IF IMAGE PROVIDED: Use SD3 Image-to-Image endpoint
      if (options.image) {
        const formData = new FormData();
        formData.append('prompt', options.prompt);
        formData.append('image', options.image);
        formData.append('strength', (options.strength || 0.7).toString());
        formData.append('seed', seed.toString());
        formData.append('output_format', 'png');
        formData.append('mode', 'image-to-image');
        formData.append('model', 'sd3.5-large'); // Use SD3.5 Large for better results

        if (options.negativePrompt) {
          formData.append('negative_prompt', options.negativePrompt);
        }

        // Note: SD3 request requires multipart/form-data
        response = await fetch(`${this.baseUrl}/v2beta/stable-image/generate/sd3`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: 'application/json',
          },
          body: formData,
        });
      } else {
        // TEXT-TO-IMAGE: Use Core endpoint (faster, cheaper)
        const aspectRatioMap: Record<string, string> = {
          '1:1': '1:1',
          '16:9': '16:9',
          '9:16': '9:16',
          '4:3': '4:3',
          '3:4': '3:4',
        };
        const aspectRatio = aspectRatioMap[options.aspectRatio || '1:1'] || '1:1';

        response = await fetch(`${this.baseUrl}/v2beta/stable-image/generate/core`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${this.apiKey}`,
            Accept: 'application/json',
          },
          body: this.buildFormData(options.prompt, aspectRatio, seed, options.negativePrompt),
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error('Stability AI request failed', {
          action: 'stability_generate_error',
          metadata: {
            status: response.status,
            error: errorText.substring(0, 500),
          },
        });
        throw new DomainError({
          code: ErrorCode.PLATFORM_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: `Stability AI error: ${response.status} - ${errorText}`,
          context: {
            requestId: '',
            businessId: '',
            platform: 'stability',
            action: 'generate_image',
            metadata: { statusCode: response.status, prompt: options.prompt.substring(0, 100), errorText: errorText.substring(0, 200) },
            originalError: errorText,
          },
          isRecoverable: false,
        });
      }

      const data = await response.json();

      // Extract base64 image from response
      const images: string[] = [];
      if (data.image) {
        // Single image response
        images.push(`data:image/png;base64,${data.image}`);
      } else if (data.artifacts && data.artifacts.length > 0) {
        // Legacy format with artifacts array
        for (const artifact of data.artifacts) {
          if (artifact.base64) {
            images.push(`data:image/png;base64,${artifact.base64}`);
          }
        }
      }

      if (images.length === 0) {
        this.logger.error('No image in Stability AI response', {
          action: 'stability_no_image',
          metadata: { response: JSON.stringify(data).substring(0, 500) },
        });
        throw new DomainError({
          code: ErrorCode.PLATFORM_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: 'No image generated from Stability AI',
          context: {
            requestId: '',
            businessId: '',
            platform: 'stability',
            action: 'generate_image',
            metadata: { prompt: options.prompt.substring(0, 100), responseData: JSON.stringify(data).substring(0, 200) },
          },
          isRecoverable: false,
        });
      }

      this.logger.info('Image generated successfully', {
        action: 'stability_generate_success',
        metadata: { seed, imagesCount: images.length, type: options.image ? 'img2img' : 'txt2img' },
      });

      return {
        images,
        seed,
        prompt: options.prompt,
      };
    } catch (error) {
      this.logger.error('Stability AI image generation failed', {
        action: 'stability_generate_failed',
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
      throw error;
    }
  }

  /**
   * Build FormData for Stability API Core (Text-to-Image)
   */
  private buildFormData(
    prompt: string,
    aspectRatio: string,
    seed: number,
    negativePrompt?: string
  ): FormData {
    const formData = new FormData();
    formData.append('prompt', prompt);
    formData.append('aspect_ratio', aspectRatio);
    formData.append('seed', seed.toString());
    formData.append('output_format', 'png');

    if (negativePrompt) {
      formData.append('negative_prompt', negativePrompt);
    }

    return formData;
  }

  /**
   * Enhance prompt using Gemini for better image generation
   * This can be called before generateImage for better results
   */
  public async enhancePromptForImage(
    originalPrompt: string,
    geminiAdapter: { generateContentViaWorker: (prompt: string) => Promise<string> }
  ): Promise<string> {
    const enhancementPrompt = `Enhance this prompt for image generation. Make it more detailed and descriptive for AI image generation. Keep it concise (max 100 words).

Original prompt: "${originalPrompt}"

Return ONLY the enhanced prompt, no explanations.`;

    try {
      const enhanced = await geminiAdapter.generateContentViaWorker(enhancementPrompt);
      return enhanced.trim();
    } catch {
      return originalPrompt;
    }
  }
}
