import { DomainError, ValidationError, ErrorCode, ErrorSeverity, PublishingError } from '@domain/errors/DomainError';
import { PublishCommand, PublishResult } from '@domain/ports/IPlatformAdapter';
import { Media } from '@domain/value-objects/Media';

import { IG_CONSTANTS } from './constants';
import { InstagramClient } from './InstagramClient';
import { InstagramHelpers } from './InstagramHelpers';

export class InstagramPublisher {
  constructor(private readonly client: InstagramClient) {}

  public async publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult> {
    const { content, media, accessToken, targetId } = command;

    // Generate idempotency key for duplicate prevention
    const idempotencyKey = command.postId && command.publishAttempt 
      ? `${command.postId}-${command.publishAttempt}` 
      : undefined;

    const userId = await this.client.resolveIgUserId(targetId, accessToken);
    if (!userId) {
      throw new PublishingError(
        { platform: 'instagram', action: 'publish', requestId: '', businessId: targetId },
        'Invalid User ID'
      );
    }

    const caption = content.text;

    const isVideo = media.some((m) => m.isVideo());
    const isImage = media.some((m) => m.isImage());
    const isCarousel = media.length > 1;

    let result: { id: string };

    if (isCarousel) {
      return this.publishCarousel(userId, media, caption, accessToken, idempotencyKey);
    }
    if (isVideo) {
      result = await this.publishSingleMedia(userId, media[0].url, caption, accessToken, 'VIDEO', idempotencyKey);
    } else if (isImage) {
      result = await this.publishSingleMedia(userId, media[0].url, caption, accessToken, 'IMAGE', idempotencyKey);
    } else {
      throw new PublishingError(
        { platform: 'instagram', action: 'publish', requestId: '', businessId: userId },
        'No media provided. Instagram requires media.'
      );
    }

    return {
      platformPostId: `${IG_CONSTANTS.PREFIX}${result.id}`,
      permalink: null,
      publishedAt: new Date(),
    };
  }

  public async publishStory(
    userId: string,
    mediaUrl: string,
    accessToken: string
  ): Promise<{ id: string }> {
    const id = await this.client.resolveIgUserId(userId, accessToken);
    if (!id) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: '',
          platform: 'instagram',
          action: 'publish_story',
          metadata: { userId, mediaUrl: mediaUrl.substring(0, 100) },
        },
        'Invalid User ID'
      );
    }

    const isVideo = InstagramHelpers.isVideoUrl(mediaUrl);

    const params: any = {
      access_token: accessToken,
      media_type: 'STORIES',
    };
    if (isVideo) {
      params.video_url = mediaUrl;
    } else {
      params.image_url = mediaUrl;
    }

    const containerParams = new URLSearchParams(params);
    const containerUrl = `${IG_CONSTANTS.API_URL}/${id}/media?${containerParams}`;
    const container = await this.client.executeRequest<{ id: string }>(
      containerUrl,
      { method: 'POST' },
      { action: 'publishStory:container' }
    );

    await this.client.waitForContainerReady(container.id, accessToken, isVideo ? 40 : 20);

    const publishUrl = `${IG_CONSTANTS.API_URL}/${id}/media_publish`;
    const res = await this.client.executeRequest<{ id: string }>(
      publishUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: container.id, access_token: accessToken }),
      },
      { action: 'publishStory:publish' }
    );

    return { id: res.id };
  }

  public async publishReel(
    userId: string,
    videoUrl: string,
    caption: string,
    accessToken: string,
    options?: { scheduledPublishTime?: number }
  ): Promise<{ id: string }> {
    if (options?.scheduledPublishTime) {
      throw new PublishingError(
        { platform: 'instagram', action: 'publishReel', requestId: '', businessId: '' },
        'Native scheduling for Reels not supported via API yet'
      );
    }

    const id = await this.client.resolveIgUserId(userId, accessToken);
    if (!id) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: '',
          platform: 'instagram',
          action: 'publish_reel',
          metadata: { userId, videoUrl: videoUrl.substring(0, 100) },
        },
        'Invalid User ID'
      );
    }

    return this.publishSingleMedia(id, videoUrl, caption, accessToken, 'REELS');
  }

  private async publishSingleMedia(
    userId: string,
    mediaUrl: string,
    caption: string,
    accessToken: string,
    mediaType: 'IMAGE' | 'VIDEO' | 'REELS',
    idempotencyKey?: string
  ): Promise<{ id: string }> {
    const params: any = {
      access_token: accessToken,
      caption,
    };

    if (idempotencyKey) {
      params.idempotency_key = idempotencyKey;
    }

    if (mediaType === 'REELS') {
      params.media_type = 'REELS';
      params.video_url = mediaUrl;
    } else if (mediaType === 'VIDEO') {
      params.media_type = 'VIDEO';
      params.video_url = mediaUrl;
    } else {
      params.image_url = mediaUrl;
    }

    const qs = new URLSearchParams(params);
    const containerUrl = `${IG_CONSTANTS.API_URL}/${userId}/media?${qs}`;

    const container = await this.client.executeRequest<{ id: string }>(
      containerUrl,
      { method: 'POST' },
      { action: `publish${mediaType}:container` }
    );

    await this.client.waitForContainerReady(
      container.id,
      accessToken,
      mediaType === 'VIDEO' || mediaType === 'REELS' ? 40 : 20
    );

    const publishUrl = `${IG_CONSTANTS.API_URL}/${userId}/media_publish`;
    const res = await this.client.executeRequest<{ id: string }>(
      publishUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: container.id, access_token: accessToken }),
      },
      { action: `publish${mediaType}:publish` }
    );

    return { id: res.id };
  }

  private async publishCarousel(
    userId: string,
    mediaItems: Media[],
    caption: string,
    accessToken: string,
    idempotencyKey?: string
  ): Promise<PublishResult> {
    const itemIds: string[] = [];
    for (const item of mediaItems) {
      const isVideo = item.isVideo();
      const params: any = {
        access_token: accessToken,
        is_carousel_item: 'true',
      };
      if (isVideo) {
        params.media_type = 'VIDEO';
        params.video_url = item.url;
      } else {
        params.image_url = item.url;
      }
      const qs = new URLSearchParams(params);
      const url = `${IG_CONSTANTS.API_URL}/${userId}/media?${qs}`;
      const res = await this.client.executeRequest<{ id: string }>(
        url,
        { method: 'POST' },
        { action: 'publishCarousel:item' }
      );

      if (isVideo) {
        await this.client.waitForContainerReady(res.id, accessToken);
      }

      itemIds.push(res.id);
    }

    const containerUrl = `${IG_CONSTANTS.API_URL}/${userId}/media`;
    const containerRes = await this.client.executeRequest<{ id: string }>(
      containerUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          media_type: 'CAROUSEL',
          caption,
          children: itemIds,
          access_token: accessToken,
          ...(idempotencyKey && { idempotency_key: idempotencyKey }),
        }),
      },
      { action: 'publishCarousel:container' }
    );

    await this.client.waitForContainerReady(containerRes.id, accessToken);

    const publishUrl = `${IG_CONSTANTS.API_URL}/${userId}/media_publish`;
    const finalRes = await this.client.executeRequest<{ id: string }>(
      publishUrl,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ creation_id: containerRes.id, access_token: accessToken }),
      },
      { action: 'publishCarousel:publish' }
    );

    return {
      platformPostId: `${IG_CONSTANTS.PREFIX}${finalRes.id}`,
      permalink: null,
      publishedAt: new Date(),
    };
  }
}
