import { PublishCommand, PublishResult } from '@domain/ports/IPlatformAdapter';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors';

import { GoogleClient } from './GoogleClient';
import { GOOGLE_CONSTANTS } from './GoogleConstants';
import { GoogleHelpers } from './GoogleHelpers';

export class GooglePublisher {
  constructor(private readonly client: GoogleClient) {}

  async publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult> {
    this.validateContentForPublish(command, requestId, businessId);

    const payload = GoogleHelpers.buildPayload(command);

    // This logic was in executeWithRetry closure in original adapter
    // Now delegated to client.createPost which handles retry internally
    const response = await this.client.createPost(command.targetId, payload, command.accessToken);

    return {
      platformPostId: response.name,
      permalink: response.callToAction?.url || null,
      publishedAt: new Date(response.createTime),
    };
  }

  private validateContentForPublish(command: PublishCommand, requestId: string, businessId: string) {
    const validation = GoogleHelpers.validateContent(command.content, command.media);
    if (!validation.isValid) {
      // We need to throw the exact error type expected by domain
      // But here we might just throw Error and let Adapter or Client normalize?
      // Original code threw PublishingError.
      // Let's rely on upper layer or throw generic error that Adapter catches?
      // Better: Adapter responsibility to catch and normalize, but Publisher logic enforces rules.
      throw new ValidationError(
        {
          requestId,
          businessId,
          platform: 'google',
          action: 'validate_content',
          metadata: { contentLength: command.content?.text?.length, mediaCount: command.media?.length },
        },
        validation.reason || 'Invalid content'
      );
    }

    if (command.scheduledTime) {
      throw new ValidationError(
        {
          requestId,
          businessId,
          platform: 'google',
          action: 'validate_scheduling',
          metadata: { scheduledTime: command.scheduledTime },
        },
        'Google Business does not support scheduled posts via API natively'
      );
    }
  }
}
