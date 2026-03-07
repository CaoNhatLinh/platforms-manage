import { DomainError, ErrorCode, ErrorSeverity } from '../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../domain/ports/ILogger';
import { Media } from '../../domain/value-objects/Media';
import { Platform } from '../../domain/value-objects/Platform';
import { PostContent } from '../../domain/value-objects/PostContent';

import { IContentTypeStrategy } from './publishing/IContentTypeStrategy';
import { PostStrategy } from './publishing/PostStrategy';
import { ReelStrategy } from './publishing/ReelStrategy';
import { StoryStrategy } from './publishing/StoryStrategy';

export interface PublishOptions {
  type?: 'post' | 'reel' | 'story';
  scheduledTime?: Date | null;
  providerId: string;
  title?: string;
  privacyLevel?: string; // TikTok specific - DEPRECATED: Use platformOptions instead
  platformOptions?: Record<string, any>; // NEW: Generic bag for platform specific options
  postId?: string;
  publishAttempt?: number;
  requestId: string;
  businessId: string;
}

export class ContentPublishingService {
  private readonly strategies: IContentTypeStrategy[];

  constructor(
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly logger: ILogger
  ) {
    this.strategies = [new ReelStrategy(), new StoryStrategy(), new PostStrategy()];
  }

  public async publish(
    provider: string,
    accessToken: string,
    content: PostContent,
    media: Media[],
    options: PublishOptions
  ): Promise<{ id: string }> {
    const platformName = provider.includes('_') ? provider.split('_')[0] : provider;
    const platform = Platform.fromString(platformName);
    const adapter = this.adapterFactory.getAdapter(platform);

    const type = options.type || 'post';

    this.logger.info(`[ContentPublishingService] Publishing ${type} to ${provider}`, {
      platform: platformName,
      businessId: options.providerId,
      action: 'publish',
      metadata: { type, mediaCount: media.length },
    });
    const strategy = this.strategies.find((s) => s.canHandle(type));

    if (!strategy) {
      throw new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.LOW,
        safeMessage: `Unsupported content type: ${type}`,
        context: {
          platform: platformName,
          action: 'publish',
          requestId: '',
          businessId: options.providerId,
        },
        isRecoverable: false,
      });
    }
    return strategy.publish(adapter, {
      ...options,
      content,
      media,
      accessToken,
    });
  }
}
