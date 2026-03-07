import { PublishCommand, PublishResult } from '@domain/ports/IPlatformAdapter';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors';

import { TIKTOK_CONSTANTS } from './constants';
import { TikTokClient } from './TikTokClient';

export class TikTokPublisher {
  constructor(private readonly client: TikTokClient) {}

  public async publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult> {
    // Generate idempotency key for duplicate prevention
    const idempotencyKey = command.postId && command.publishAttempt 
      ? `${command.postId}-${command.publishAttempt}` 
      : undefined;

    const carriesVideo = command.media.some((m) => m.isVideo());
    const postId = carriesVideo
      ? await this.publishVideo(command, idempotencyKey, requestId, businessId)
      : await this.publishPhotos(command, idempotencyKey, requestId, businessId);

    return {
      platformPostId: postId,
      permalink: null,
      publishedAt: new Date(),
    };
  }

  public async publishReel(
    pageId: string,
    videoUrl: string,
    caption: string,
    accessToken: string,
    options?: { title?: string; privacyLevel?: string }
  ): Promise<{ id: string }> {
    const dummyCommand: any = {
      targetId: pageId,
      accessToken,
      content: { text: caption },
      media: [{ url: videoUrl, type: 'video' }],
      platformSpecific: {
        title: options?.title,
        privacyLevel: options?.privacyLevel,
      },
    };

    const id = await this.publishVideo(dummyCommand, undefined, '', '');
    return { id };
  }

  private async publishVideo(command: PublishCommand, idempotencyKey: string | undefined, requestId: string, businessId: string): Promise<string> {
    const videoMedia = command.media.find((m) => m.isVideo());
    if (!videoMedia) {
      throw new ValidationError(
        {
          requestId,
          businessId,
          platform: 'tiktok',
          action: 'publish_video',
          metadata: { mediaCount: command.media.length, mediaTypes: command.media.map(m => m.type) },
        },
        'TikTok video publish requires video media'
      );
    }

    const videoBuffer = await this.fetchMediaBuffer(videoMedia.url);
    const tiktokOptions = (command.platformSpecific?.tiktok ||
      command.platformSpecific ||
      {}) as Record<string, any>;

    const initUrl = `${TIKTOK_CONSTANTS.API_URL}/post/publish/video/init/`;
    const body = {
      post_info: {
        title: ((command.platformSpecific?.title as string) || command.content.text).substring(
          0,
          150
        ),
        privacy_level: (tiktokOptions.privacyLevel as string) || 'PUBLIC_TO_EVERYONE',
        disable_comment: tiktokOptions.disableComment ?? false,
        disable_duet: tiktokOptions.disableDuet ?? false,
        disable_stitch: tiktokOptions.disableStitch ?? false,
        ...(idempotencyKey && { idempotency_key: idempotencyKey }),
      },
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: videoBuffer.byteLength,
        chunk_size: videoBuffer.byteLength,
        total_chunk_count: 1,
      },
    };

    const initRes = await this.client.executeRequest<{ upload_url: string; publish_id: string }>(
      initUrl,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${command.accessToken}`,
        },
        body: JSON.stringify(body),
      },
      { action: 'publishVideoInit', businessId: command.targetId }
    );
    const uploadRes = await fetch(initRes.upload_url, {
      method: 'PUT',
      headers: {
        'Content-Type': 'video/mp4',
        'Content-Length': videoBuffer.byteLength.toString(),
        'Content-Range': `bytes 0-${videoBuffer.byteLength - 1}/${videoBuffer.byteLength}`,
      },
      body: videoBuffer,
    });

    if (!uploadRes.ok) {
      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: `TikTok video upload failed: ${uploadRes.statusText}`,
        context: {
          requestId,
          businessId,
          platform: 'tiktok',
          action: 'upload_video',
          metadata: { statusCode: uploadRes.status, publishId: initRes.publish_id },
          originalError: uploadRes.statusText,
        },
        isRecoverable: false,
      });
    }

    return initRes.publish_id;
  }

  private async fetchMediaBuffer(url: string): Promise<ArrayBuffer> {
    const res = await fetch(url, { method: 'GET' });
    if (!res.ok) {
      throw new DomainError({
        code: ErrorCode.PLATFORM_ERROR,
        severity: ErrorSeverity.HIGH,
        safeMessage: `Failed to download media: ${res.statusText}`,
        context: {
          requestId: '',
          businessId: '',
          platform: 'tiktok',
          action: 'download_media',
          metadata: { url: url.substring(0, 100), statusCode: res.status },
          originalError: res.statusText,
        },
        isRecoverable: false,
      });
    }
    return await res.arrayBuffer();
  }

  private async publishPhotos(command: PublishCommand, idempotencyKey: string | undefined, requestId: string, businessId: string): Promise<string> {
    const photos = command.media.filter((m) => !m.isVideo());
    if (photos.length === 0) {
      throw new ValidationError(
        {
          requestId,
          businessId,
          platform: 'tiktok',
          action: 'publish_photos',
          metadata: { mediaCount: command.media.length, mediaTypes: command.media.map(m => m.type) },
        },
        'TikTok photo publish requires photo media'
      );
    }

    const url = `${TIKTOK_CONSTANTS.API_URL}/post/publish/content/share/`;
    const result = await this.client.executeRequest<{ publish_id: string }>(
      url,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${command.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          post_info: {
            description: command.content.text,
            privacy_level: command.platformSpecific?.privacyLevel || 'PUBLIC_TO_EVERYONE',
            ...(idempotencyKey && { idempotency_key: idempotencyKey }),
          },
          source_info: {
            source: 'PULL_FROM_URL',
            photo_cover_index: 0,
            photo_images: photos.map((p) => p.url),
          },
          post_mode: 'DIRECT_POST',
          media_type: 'PHOTO',
        }),
      },
      { action: 'publishPhotos', businessId: command.targetId }
    );

    return result.publish_id;
  }
}
