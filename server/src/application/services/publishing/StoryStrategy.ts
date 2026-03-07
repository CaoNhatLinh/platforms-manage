/**
 * Story Publishing Strategy
 */

import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IPlatformAdapter } from '../../../domain/ports/IPlatformAdapter';

import { IContentTypeStrategy, PublishOptions } from './IContentTypeStrategy';

export class StoryStrategy implements IContentTypeStrategy {
  canHandle(type: string): boolean {
    return type === 'story';
  }

  async publish(adapter: IPlatformAdapter, options: PublishOptions): Promise<{ id: string }> {
    if (!adapter.publishStory) {
      throw new DomainError({
        code: ErrorCode.OPERATION_NOT_SUPPORTED,
        severity: ErrorSeverity.WARNING,
        safeMessage: `Stories are not supported on ${adapter.platform.type}`,
        context: {
          platform: adapter.platform.type,
          action: 'publishStory',
          requestId: '',
          businessId: options.providerId,
        },
        isRecoverable: false,
      });
    }

    const mediaItem = options.media[0];
    if (!mediaItem) {
      throw new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.LOW,
        safeMessage: 'Story requires media',
        context: {
          platform: adapter.platform.type,
          action: 'publishStory',
          requestId: '',
          businessId: options.providerId,
        },
        isRecoverable: false,
      });
    }

    return await adapter.publishStory(options.providerId, mediaItem.url, options.accessToken);
  }
}
