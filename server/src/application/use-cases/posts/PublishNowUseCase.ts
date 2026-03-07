import { PostId, PostStatus } from '../../../domain/entities/Post';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform } from '../../../domain/value-objects/Platform';
import { PostContent } from '../../../domain/value-objects/PostContent';
import { ContentPublishingService } from '../../services/ContentPublishingService';
import { PlaceholderResolverService } from '../../services/PlaceholderResolverService';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';

export class PublishNowUseCase {
  constructor(
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly contentPublishingService: ContentPublishingService,
    private readonly logger: ILogger,
    private readonly placeholderResolver?: PlaceholderResolverService
  ) {}

  public async execute(userId: string, postId: string, requestId: string): Promise<any> {
    const post = await this.postRepository.findById({ value: postId } as PostId);

    if (!post || post.userId.value !== userId) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Post not found or access denied',
        context: {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'publish_now',
          metadata: { postId },
        },
        isRecoverable: false,
      });
    }

    if (post.status === PostStatus.PUBLISHED) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'publish_now',
          metadata: { postId, currentStatus: post.status },
        },
        'Post is already published'
      );
    }

    // Check approval status - reject if pending approval or rejected
    if (!post.isApproved()) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'publish_now',
          metadata: { postId, currentStatus: post.status, approvalStatus: post.approvalStatus },
        },
        `Cannot publish post: approval status is ${post.approvalStatus}`
      );
    }

    this.logger.info('Publishing scheduled post now', {
      requestId,
      businessId: userId,
      action: 'PublishNow',
      metadata: { postId },
    });

    // 1. Get Accounts
    const targetAccountIds = post.targetAccounts.map((id) => id.value);
    const accounts = await Promise.all(
      targetAccountIds.map((id) => this.accountRepository.findById(id))
    );
    const validAccounts = accounts.filter((acc) => acc !== null);

    if (validAccounts.length === 0) {
      throw new ValidationError(
        {
          requestId,
          businessId: userId,
          platform: 'system',
          action: 'publish_now',
          metadata: { postId, requestedAccountIds: targetAccountIds, validAccountCount: validAccounts.length },
        },
        'No valid accounts found for this post'
      );
    }

    const results = [];
    const platformIds = new Map<string, string>();
    let anySuccess = false;

    // 2. Publish to each account
    for (const account of validAccounts) {
      try {
        // Resolve account-specific content, media and options (overrides)
        let accountContent = post.getContentForAccount(account);
        const accountMedia = post.getMediaForAccount(account);
        const override = post.getOverrideForAccount(account);
        const platformOptions = override?.options || post.originalPayload?.platformOptions;

        // Resolve placeholders at publish time
        if (this.placeholderResolver) {
          accountContent = await this.placeholderResolver.resolvePostContent(
            userId, accountContent
          );
        }

        const result = await this.contentPublishingService.publish(
          account.provider,
          account.accessToken,
          accountContent,
          accountMedia,
          {
            type: 'post', // Assuming 'post' type for generic publish now
            providerId: account.providerId,
            scheduledTime: null, // Publish immediately
            platformOptions,
            postId: post.id.value,
            publishAttempt: post.publishAttempts || 1,
            requestId,
            businessId: account.id || 'unknown',
          }
        );

        if (result.id) {
          platformIds.set(account.id!, result.id);
          anySuccess = true;

          results.push({
            accountId: account.id,
            platform: account.provider,
            success: true,
            platformPostId: result.id,
          });
        } else {
          // Logic unreachable if service always throws on error, but keeping fallback
          results.push({
            accountId: account.id,
            platform: account.provider,
            success: false,
            error: 'No platform ID returned',
          });
        }
      } catch (error) {
        this.logger.error(
          'Failed to publish post immediately',
          {
            requestId,
            businessId: userId,
            platform: account.provider,
            action: 'PublishNow',
          },
          error as Error
        );

        results.push({
          accountId: account.id,
          platform: account.provider,
          success: false,
          error: (error as Error).message,
        });
      }
    }

    // 3. Update Post Status if at least one success
    if (anySuccess) {
      const publishedPost = post.markAsPublished(platformIds);
      await this.postRepository.save(publishedPost);

      this.logger.info('Post marked as published (PublishNow)', {
        requestId,
        businessId: userId,
        metadata: { postId, platformIds: Object.fromEntries(platformIds) },
      });
    }

    return {
      success: anySuccess,
      results,
      post: anySuccess ? { id: postId, status: PostStatus.PUBLISHED } : undefined,
    };
  }
}
