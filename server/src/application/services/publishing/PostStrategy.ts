/**
 * Standard Post Publishing Strategy (Default)
 */

import { IPlatformAdapter } from '../../../domain/ports/IPlatformAdapter';
import { PublishCommand } from '../../../domain/ports/IPublisherPort';

import { IContentTypeStrategy, PublishOptions } from './IContentTypeStrategy';

export class PostStrategy implements IContentTypeStrategy {
  canHandle(type: string): boolean {
    return type === 'post' || !type;
  }

  async publish(adapter: IPlatformAdapter, options: PublishOptions): Promise<{ id: string }> {
    const command: PublishCommand = {
      content: options.content,
      media: options.media,
      scheduledTime: options.scheduledTime ? ({ value: options.scheduledTime } as any) : null,
      accessToken: options.accessToken,
      targetId: options.providerId,
      platformSpecific: {
        ...options.platformOptions, // NEW: Spread generic options
        title: options.title,
        privacyLevel: options.platformOptions?.privacyLevel, // Keep explicit if needed by adapter types
      },
      postId: options.postId,
      publishAttempt: options.publishAttempt,
    };

    const result = await adapter.publish(command, options.requestId, options.businessId);
    return { id: result.platformPostId };
  }
}
