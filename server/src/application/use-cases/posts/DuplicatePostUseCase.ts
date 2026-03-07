import { v4 as uuidv4 } from 'uuid';

import { Post, PostStatus, ContentSource, PostId } from '../../../domain/entities/Post';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Media, MediaType } from '../../../domain/value-objects/Media';
import { OriginalPayload } from '../../../domain/value-objects/OriginalPayload';
import { Platform } from '../../../domain/value-objects/Platform';
import { PostContent } from '../../../domain/value-objects/PostContent';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class DuplicatePostUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort
  ) {}

  async execute(originalPostId: string, userId: string): Promise<Post> {
    let originalPost: Post | null = null;

    const parsedId = Platform.parseEntityId(originalPostId);

    if (parsedId) {
      originalPost = await this.fetchExternalPost(parsedId, userId);
    }

    if (!originalPost) {
      originalPost = await this.postRepository.findById({ value: originalPostId });
    }

    if (!originalPost) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Original post not found',
        context: {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'duplicate_post',
          metadata: { originalPostId },
        },
        isRecoverable: false,
      });
    }

    const newPostId = { value: uuidv4() };

    const newPost = Post.create({
      id: newPostId,
      userId: originalPost.userId,
      content: originalPost.content,
      media: originalPost.media,
      targetAccounts: originalPost.targetAccounts,
      scheduledTime: null,
      status: PostStatus.DRAFT,
      platform: originalPost.platform,
      originalPayload: originalPost.originalPayload,
      repeatConfig: undefined,
      groupId: undefined,
      contentSource: ContentSource.CUSTOM,
      displayTimezone: originalPost.displayTimezone,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await this.postRepository.save(newPost);
    return newPost;
  }

  private async fetchExternalPost(
    parsedId: { platform: any; providerId?: string; postId: string },
    userId: string
  ): Promise<Post | null> {
    try {
      const platformName = parsedId.platform.toString();
      const providerId = parsedId.providerId;
      const apiPostId = parsedId.postId;

      if (!providerId) {
        return null;
      }

      const accounts = await this.accountRepository.findByPlatformAndUser(
        userId,
        Platform.fromString(platformName)
      );

      const account = accounts.find((a) => a.providerId === providerId);
      if (!account) {
        return null;
      }

      if (!account.id) {
        return null;
      }

      const adapter = this.adapterFactory.getAdapter(Platform.fromString(platformName));

      const externalDetails = await adapter.getPostDetails(apiPostId, account.accessToken, userId, {
        id: account.id,
        providerId: account.providerId,
        name: account.name,
        accessToken: account.accessToken,
        provider: platformName,
      });

      if (!externalDetails.found || !externalDetails.postData) {
        return null;
      }

      const postData = externalDetails.postData;

      const content = PostContent.create(postData.content || '', postData.sharedLink || null);

      const media = (postData.media || []).map((m: any) =>
        Media.create(m.url, m.type === 'image' ? MediaType.IMAGE : MediaType.VIDEO)
      );

      let postType: 'post' | 'reel' | 'story' = 'post';
      if (postData.type === 'story') {
        postType = 'story';
      } else if (postData.type === 'reel' || postData.isReel) {
        postType = 'reel';
      }

      const originalPayload: OriginalPayload = {
        type: postType,
        createdAt: new Date(),
      };

      return Post.create({
        id: { value: `temp_${apiPostId}` },
        userId: { value: userId },
        content,
        media,
        targetAccounts: [{ value: account.id }],
        scheduledTime: null,
        status: PostStatus.PUBLISHED,
        platform: platformName,
        originalPayload,
        createdAt: postData.createdAt || new Date(),
      });
    } catch (error) {
      return null;
    }
  }
}
