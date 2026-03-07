import { PublishCommand, PublishResult } from '@domain/ports/IPlatformAdapter';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors/DomainError';
import { isVideoUrl } from '@utils/mediaUtils';

import { FacebookClient } from './FacebookClient';
import { FacebookHelpers } from './FacebookHelpers';

export class FacebookPublisher {
  constructor(private readonly client: FacebookClient) {}

  public async publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult> {
    FacebookHelpers.validateScheduleLimit(command.scheduledTime);

    // Generate idempotency key for duplicate prevention
    const idempotencyKey = command.postId && command.publishAttempt 
      ? `${command.postId}-${command.publishAttempt}` 
      : undefined;

    const { text } = command.content;
    const link = command.content.link || undefined;
    const mediaUrls = command.media.map((m: any) => m.url);

    const postType = (command.platformSpecific?.type as string)?.toLowerCase();

    if (postType === 'story') {
      if (mediaUrls.length === 0) {
        throw new ValidationError(
          { requestId: '', businessId: command.postId || 'system', platform: 'facebook', action: 'publish_story' },
          'Story requires media'
        );
      }
      const result = await this.publishStory(command.targetId, mediaUrls[0], command.accessToken);
      return {
        platformPostId: result.id,
        permalink: null,
        publishedAt: new Date(),
      };
    }

    const videoUrl =
      mediaUrls.find((url: string) => isVideoUrl(url)) ||
      (link && isVideoUrl(link) ? link : undefined);

    if (postType === 'reel' || (videoUrl && postType !== 'feed' && postType !== 'post')) {
      if (!videoUrl) {
        throw new ValidationError(
          { requestId: '', businessId: command.postId || 'system', platform: 'facebook', action: 'publish_reel' },
          'Reel request requires video media'
        );
      }

      const result = await this.publishReel(command.targetId, videoUrl, text, command.accessToken, {
        scheduledPublishTime: command.scheduledTime
          ? command.scheduledTime.toUnixTimestamp()
          : undefined,
      });
      return {
        platformPostId: result.id,
        permalink: null,
        publishedAt: new Date(),
      };
    }

    const pictureUrl = mediaUrls.find((url: string) => !isVideoUrl(url));
    if (link && pictureUrl) {
      const fbOptions = command.platformSpecific || {};
      const linkName = (fbOptions.name || fbOptions.title || fbOptions.linkTitle) as
        | string
        | undefined;
      const linkCaption = (fbOptions.caption || fbOptions.linkCaption) as string | undefined;

      const payload = FacebookHelpers.buildFeedPayload(
        text,
        link,
        undefined,
        command.scheduledTime?.toUnixTimestamp(),
        pictureUrl,
        linkName,
        linkCaption,
        idempotencyKey
      );
      const id = await this.client.postFeed(command.targetId, payload, command.accessToken);
      return { platformPostId: id, permalink: null, publishedAt: new Date() };
    }

    if (mediaUrls.length > 0) {
      const attachedMediaIds: string[] = [];
      for (const url of mediaUrls) {
        const photoId = await this.client.uploadPhoto(
          command.targetId,
          url,
          command.accessToken,
          false
        );
        if (photoId) {
          attachedMediaIds.push(photoId);
        }
      }

      if (attachedMediaIds.length > 0) {
        const payload = FacebookHelpers.buildFeedPayload(
          text,
          link,
          attachedMediaIds,
          command.scheduledTime?.toUnixTimestamp(),
          undefined,
          undefined,
          undefined,
          idempotencyKey
        );
        const id = await this.client.postFeed(command.targetId, payload, command.accessToken);
        return { platformPostId: id, permalink: null, publishedAt: new Date() };
      }
    }

    const fbOptions = command.platformSpecific || {};
    const linkName = (fbOptions.name || fbOptions.title || fbOptions.linkTitle) as
      | string
      | undefined;
    const linkCaption = (fbOptions.caption || fbOptions.linkCaption) as string | undefined;

    const payload = FacebookHelpers.buildFeedPayload(
      text,
      link,
      undefined,
      command.scheduledTime?.toUnixTimestamp(),
      undefined, // Picture handled above or auto-scraped
      linkName,
      linkCaption,
      idempotencyKey
    );
    const id = await this.client.postFeed(command.targetId, payload, command.accessToken);

    return {
      platformPostId: id,
      permalink: null,
      publishedAt: new Date(),
    };
  }

  public async publishStory(
    pageIdOrUserId: string,
    mediaUrl: string,
    accessToken: string
  ): Promise<{ id: string }> {
    if (isVideoUrl(mediaUrl)) {
      return this.publishVideoStory(pageIdOrUserId, mediaUrl, accessToken);
    }
    return this.publishPhotoStory(pageIdOrUserId, mediaUrl, accessToken);
  }

  private async publishPhotoStory(
    pageId: string,
    photoUrl: string,
    accessToken: string
  ): Promise<{ id: string }> {
    const photoId = await this.client.uploadPhoto(pageId, photoUrl, accessToken, false);

    const storyId = await this.client.createPhotoStory(pageId, photoId, accessToken);
    return { id: storyId };
  }

  private async publishVideoStory(
    pageId: string,
    videoUrl: string,
    accessToken: string
  ): Promise<{ id: string }> {
    const { video_id, upload_url } = await this.client.initVideoStory(pageId, accessToken);

    await this.client.uploadVideoBinary(upload_url, videoUrl, accessToken, false);

    const id = await this.client.finishVideoStory(pageId, video_id, accessToken);
    return { id: id || video_id };
  }

  public async publishReel(
    pageId: string,
    videoUrl: string,
    caption: string,
    accessToken: string,
    options?: { scheduledPublishTime?: number; title?: string; privacyLevel?: string }
  ): Promise<{ id: string }> {
    const { video_id, upload_url } = await this.client.initReel(pageId, accessToken);

    await this.client.uploadVideoBinary(upload_url, videoUrl, accessToken, true);

    const finishParams: Record<string, unknown> = {
      access_token: accessToken,
      video_id,
      upload_phase: 'finish',
      video_state: options?.scheduledPublishTime ? 'SCHEDULED' : 'PUBLISHED',
      description: caption,
    };

    if (options?.scheduledPublishTime) {
      finishParams.scheduled_publish_time = options.scheduledPublishTime;
    }
    if (options?.title) {
      finishParams.title = options.title;
    }

    const id = await this.client.finishReel(pageId, finishParams);
    return { id: id || video_id };
  }
}
