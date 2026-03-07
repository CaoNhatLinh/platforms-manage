import {
  PostDetailDTO,
  RawPost,
  SocialAccountInfo,
  AccountInfo,
  MediaItem,
  PublishCommand,
} from '@domain/ports/IPlatformAdapter';
import { Media } from '@domain/value-objects/Media';
import { Platform } from '@domain/value-objects/Platform';
import { PostContent } from '@domain/value-objects/PostContent';
import { determineMediaType } from '@utils/mediaUtils';
import { getStableAvatarUrl } from '../../../../helpers/avatar.helper';

import { GOOGLE_CONSTANTS } from './GoogleConstants';
import { GooglePostData } from './types';

export class GoogleHelpers {
  static buildPayload(command: PublishCommand): any {
    const options = command.platformSpecific || {};

    const payload: any = {
      languageCode: options.languageCode || 'en-US',
      topicType: options.topicType || 'STANDARD',
      summary: command.content.text,
    };

    // Handle Event/Offer/Alert types if specified
    if (options.event) {
      payload.event = options.event;
    }
    if (options.offer) {
      payload.offer = options.offer;
    }

    // CTA handling: Allow override from options, otherwise fallback to content.link
    if (options.callToAction) {
      payload.callToAction = options.callToAction;
    } else if (command.content.hasLink()) {
      payload.callToAction = {
        actionType: 'LEARN_MORE',
        url: command.content.link!,
      };
    }

    if (command.media.length > 0) {
      payload.media = command.media.map((m) => ({
        mediaFormat: m.isVideo() ? 'VIDEO' : 'PHOTO',
        sourceUrl: m.url,
      }));
    }
    return payload;
  }

  static mapToDTO(
    googlePost: GooglePostData,
    userId: string,
    account: SocialAccountInfo
  ): PostDetailDTO {
    const media = this.buildMedia(googlePost);
    const accountInfo = this.mapAccountInfo(account);

    return {
      id: `${GOOGLE_CONSTANTS.PREFIX}${googlePost.name}`,
      userId,
      content: googlePost.summary || '',
      media: media.length > 0 ? media : undefined,
      mediaType: determineMediaType(media),
      sharedLink: googlePost.callToAction?.url,
      status: GOOGLE_CONSTANTS.STATUS.PUBLISHED,
      platform: Platform.google().type,
      socialAccountIds: [account.id],
      createdAt: new Date(googlePost.createTime),
      updatedAt: new Date(googlePost.updateTime),
      account: accountInfo,
      engagement: {
        totalReactions: 0,
        totalLikes: 0,
        totalComments: 0,
        totalShares: 0,
        totalViews: 0,
      },
    };
  }

  static mapRawPost(post: GooglePostData): RawPost {
    return {
      id: `${GOOGLE_CONSTANTS.PREFIX}${post.name}`,
      content: post.summary || '',
      createdAt: new Date(post.createTime),
      platform: Platform.google().type,
      media: this.buildMedia(post),
    };
  }

  static buildMedia(googlePost: GooglePostData): MediaItem[] {
    if (!googlePost.media) {
      return [];
    }
    return googlePost.media.map((m) => ({
      type: m.mediaFormat === 'VIDEO' ? 'video' : 'image',
      url: m.sourceUrl,
      thumbnailUrl: m.sourceUrl,
    }));
  }

  static mapAccountInfo(account: SocialAccountInfo): AccountInfo {
    return {
      providerId: account.providerId,
      internalId: account.id,
      name: account.name,
      avatar: getStableAvatarUrl(account.provider, account.providerId, account.avatar),
    };
  }

  static validateContent(
    content: PostContent,
    media: Media[]
  ): { isValid: boolean; reason: string | null } {
    if (content.isEmpty() && media.length === 0) {
      return { isValid: false, reason: 'Google post requires content or media' };
    }
    if (content.length() > GOOGLE_CONSTANTS.MAX_CAPTION_LENGTH) {
      return {
        isValid: false,
        reason: `Content exceeds Google limit of ${GOOGLE_CONSTANTS.MAX_CAPTION_LENGTH}`,
      };
    }
    if (media.length > GOOGLE_CONSTANTS.MAX_MEDIA_ITEMS) {
      return {
        isValid: false,
        reason: `Google supports max ${GOOGLE_CONSTANTS.MAX_MEDIA_ITEMS} media items`,
      };
    }
    return { isValid: true, reason: null };
  }
}
