/**
 * Reel Publishing Strategy
 */

import { DomainError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IPlatformAdapter } from '../../../domain/ports/IPlatformAdapter';

import { IContentTypeStrategy, PublishOptions } from './IContentTypeStrategy';

export class ReelStrategy implements IContentTypeStrategy {
  canHandle(type: string): boolean {
    return type === 'reel';
  }

  async publish(adapter: IPlatformAdapter, options: PublishOptions): Promise<{ id: string }> {
    if (!adapter.publishReel) {
      throw new DomainError({
        code: ErrorCode.OPERATION_NOT_SUPPORTED,
        severity: ErrorSeverity.WARNING,
        safeMessage: `Reels are not supported on ${adapter.platform.type}`,
        context: {
          platform: adapter.platform.type,
          action: 'publishReel',
          requestId: '',
          businessId: options.providerId,
        },
        isRecoverable: false,
      });
    }

    const video = options.media.find((m) => m.isVideo());
    if (!video) {
      throw new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.LOW,
        safeMessage: 'Reel requires at least one video file',
        context: {
          platform: adapter.platform.type,
          action: 'publishReel',
          requestId: '',
          businessId: options.providerId,
        },
        isRecoverable: false,
      });
    }

    const platformSpecific =
      options.platformOptions?.[adapter.platform.type] || options.platformOptions || {};

    return await adapter.publishReel(
      options.providerId,
      video.url,
      options.content.text,
      options.accessToken,
      {
        scheduledPublishTime: options.scheduledTime
          ? Math.floor(options.scheduledTime.getTime() / 1000)
          : undefined,
        title: options.title || platformSpecific?.title,
        privacyLevel: platformSpecific?.privacyLevel,
      }
    );
  }
}
