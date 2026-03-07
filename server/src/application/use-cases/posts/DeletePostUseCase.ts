import { PLATFORM_ID_PREFIXES, PLATFORM_NAMES, SUPPORTED_PLATFORMS } from '../../../constants';
import { PostId, PostStatus } from '../../../domain/entities/Post';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPlatformAdapter } from '../../../domain/ports/IPlatformAdapter';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { IScheduleGroupRepository } from '../../../domain/ports/IScheduleGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform } from '../../../domain/value-objects/Platform';
import { toPlatformName } from '../../../types/platform.types';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';
import { ApprovalCleanupService } from '../../services/ApprovalCleanupService';

export interface DeletePostRequest {
  platform: string;
  platformPostId: string;
  accessToken: string;
  userId: string;
}

export class DeletePostUseCase {
  private approvalCleanupService: ApprovalCleanupService | null = null;

  constructor(
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly scheduleGroupRepository: IScheduleGroupRepository,
    private readonly logger: ILogger
  ) { }

  /**
   * Set the approval cleanup service (late binding to avoid circular init order).
   */
  public setApprovalCleanupService(service: ApprovalCleanupService): void {
    this.approvalCleanupService = service;
  }

  public async deletePost(request: DeletePostRequest, requestId: string): Promise<void> {
    try {
      const platform = Platform.fromString(request.platform);
      const adapter = this.adapterFactory.getAdapter(platform);

      if (!adapter.deletePost) {
        throw new DomainError({
          code: ErrorCode.INTERNAL_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: `Platform ${request.platform} does not support post deletion`,
          context: {
            requestId,
            businessId: request.userId,
            platform: 'system',
            action: 'delete_post',
            metadata: { platform: request.platform },
          },
          isRecoverable: false,
        });
      }
      await adapter.deletePost(request.platformPostId, request.accessToken);

      this.logger.info('Post deleted successfully', {
        requestId,
        businessId: request.userId,
        platform: request.platform,
        action: 'delete_post',
      });
    } catch (error) {
      this.logger.error(
        'Failed to delete post',
        {
          requestId,
          businessId: request.userId,
          platform: request.platform,
          action: 'delete_post',
        },
        error as Error
      );
      throw error;
    }
  }

  /**
   * Smart deletion for both NATIVE scheduled posts and LOCAL scheduled posts
   *
   * ID Format Detection:
   * - Native Platform Posts: fb_xxx, ig_xxx, tiktok_xxx, google_xxx (delete from platform API)
   * - Local Scheduled Posts: post_xxx (delete from local DB + linked native if exists)
   *
   * Use Cases:
   * 1. Delete native scheduled post (created with supportsNativeScheduling=true)
   *    - ID: fb_123_456 → Delete directly from Facebook API
   *
   * 2. Delete local scheduled post (created with supportsNativeScheduling=false)
   *    - ID: post_1234567_abc → Delete from Firestore DB
   *    - If platformIds exist, also delete from native platforms (orphan cleanup)
   *
   * 3. Mixed UI scenario: User sees both types of scheduled posts in the same list
   *    - Frontend sends ID, backend auto-detects and routes correctly
   */
  public async deleteLocalPost(userId: string, postId: string): Promise<void> {
    const post = await this.postRepository.findById({ value: postId } as PostId);
    if (!post) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Post not found: ${postId}`,
        context: {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'delete_local_post',
          metadata: { postId },
        },
        isRecoverable: false,
      });
    }
    if (post.userId.value !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Access denied: Post does not belong to this user',
        context: {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'delete_local_post',
          metadata: { postId },
        },
        isRecoverable: false,
      });
    }
    if (post.status === PostStatus.PUBLISHING) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'delete_local_post',
          metadata: { postId, status: post.status },
        },
        `Cannot delete post ${postId} because it is currently publishing`
      );
    }
    for (const { prefix, platformName } of PLATFORM_ID_PREFIXES) {
      if (postId.startsWith(prefix)) {
        await this.deleteNativeScheduledPost(userId, postId, prefix, platformName);
        return;
      }
    }
    if (postId.startsWith('post_')) {
      await this.deleteLocalScheduledPost(userId, postId);
      return;
    }

    const validPrefixes = PLATFORM_ID_PREFIXES.map((p) => `${p.prefix}xxx`).join(', ');
    throw new ValidationError(
      {
        requestId: '',
        businessId: userId,
        platform: 'system',
        action: 'delete_local_post',
        metadata: { postId, validPrefixes },
      },
      `Unknown post ID format: ${postId}. Expected ${validPrefixes}, or post_xxx`
    );
  }

  /**
   * Delete native scheduled post from platform API
   */
  private async deleteNativeScheduledPost(
    userId: string,
    postId: string,
    prefix: string,
    platformName: string
  ): Promise<void> {
    const realId = postId.replace(prefix, '');
    const accounts = await this.accountRepository.findByUserId(userId);

    // For Facebook: Extract pageId from composite ID (PageID_PostID)
    if (platformName === 'facebook' && realId.includes('_')) {
      const parts = realId.split('_');
      if (parts.length >= 2) {
        const pageId = parts[0];
        const account = accounts.find((acc) => acc.providerId === pageId);

        if (account) {
          try {
            const platform = Platform.fromString(toPlatformName(account.provider));
            const adapter = this.adapterFactory.getAdapter(platform);

            if (!adapter.deletePost) {
              this.logger.warn('Platform does not support native deletion', {
                platform: platformName,
              });
              return;
            }
            await adapter.deletePost(realId, account.accessToken);

            this.logger.info('Native scheduled post deleted', {
              businessId: userId,
              platform: platformName,
              metadata: { nativePostId: realId, source: 'platform_api' },
            });
            return;
          } catch (error) {
            this.logger.error('Failed to delete native scheduled post', {
              businessId: userId,
              platform: platformName,
              metadata: { error: String(error) },
            });
            throw new DomainError({
              code: ErrorCode.INTERNAL_ERROR,
              severity: ErrorSeverity.HIGH,
              safeMessage: `Failed to delete native ${platformName} post`,
              context: {
                requestId: '',
                businessId: userId,
                platform: 'system',
                action: 'delete_native_scheduled_post',
                metadata: { platformName, originalError: (error as Error).message },
              },
              isRecoverable: false,
            });
          }
        }
      }
    }

    // For other platforms: Find account by provider match
    const account = accounts.find((acc) => toPlatformName(acc.provider) === platformName);
    if (account) {
      try {
        const platform = Platform.fromString(platformName);
        const adapter = this.adapterFactory.getAdapter(platform);

        if (!adapter.deletePost) {
          throw new DomainError({
            code: ErrorCode.INTERNAL_ERROR,
            severity: ErrorSeverity.HIGH,
            safeMessage: `Platform ${platformName} does not support post deletion`,
            context: {
              requestId: '',
              businessId: userId,
              platform: 'system',
              action: 'delete_native_scheduled_post',
              metadata: { platformName },
            },
            isRecoverable: false,
          });
        }
        await adapter.deletePost(realId, account.accessToken);

        this.logger.info('Native scheduled post deleted', {
          businessId: userId,
          platform: platformName,
          metadata: { nativePostId: realId, source: 'platform_api' },
        });
        return;
      } catch (error) {
        this.logger.error('Failed to delete native scheduled post', {
          businessId: userId,
          platform: platformName,
          metadata: { error: String(error) },
        });
        throw new DomainError({
          code: ErrorCode.INTERNAL_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: `Failed to delete native ${platformName} post`,
          context: {
            requestId: '',
            businessId: userId,
            platform: 'system',
            action: 'delete_native_scheduled_post',
            metadata: { platformName, originalError: (error as Error).message },
          },
          isRecoverable: false,
        });
      }
    }

    throw new DomainError({
      code: ErrorCode.NOT_FOUND,
      severity: ErrorSeverity.MEDIUM,
      safeMessage: `No ${platformName} account found for user`,
      context: {
        requestId: '',
        businessId: userId,
        platform: 'system',
        action: 'delete_native_scheduled_post',
        metadata: { platformName },
      },
      isRecoverable: false,
    });
  }

  /**
   * Delete local scheduled post from Firestore DB
   * Also cleanup any linked native posts (orphan scenario)
   * Also syncs with Schedule Group if post belongs to one
   */
  private async deleteLocalScheduledPost(userId: string, postId: string): Promise<void> {
    const post = await this.postRepository.findById({ value: postId } as PostId);

    if (!post) {
      throw new DomainError({
        code: ErrorCode.NOT_FOUND,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Local scheduled post not found: ${postId}`,
        context: {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'delete_local_scheduled_post',
          metadata: { postId },
        },
        isRecoverable: false,
      });
    }

    if (post.userId.value !== userId) {
      throw new DomainError({
        code: ErrorCode.UNAUTHORIZED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: 'Access denied: Post does not belong to this user',
        context: {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'delete_local_scheduled_post',
          metadata: { postId },
        },
        isRecoverable: false,
      });
    }

    if (post.status === PostStatus.PUBLISHING) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: userId,
          platform: 'system',
          action: 'delete_local_scheduled_post',
          metadata: { postId, status: post.status },
        },
        `Cannot delete post ${postId} because it is currently publishing`
      );
    }

    if (post.status === PostStatus.SCHEDULED && post.platformIds && post.platformIds.size > 0) {
      const accounts = await this.accountRepository.findByUserId(userId);

      for (const [platformKey, platformPostId] of post.platformIds.entries()) {
        try {
          const account = accounts.find(
            (acc: any) => acc.id === platformKey || acc.provider === platformKey
          );

          if (account) {
            const platform = Platform.fromString(toPlatformName(account.provider));
            const adapter = this.adapterFactory.getAdapter(platform);

            if (adapter.deletePost) {
              await adapter.deletePost(platformPostId, account.accessToken);

              this.logger.info('Deleted linked native post (orphan cleanup)', {
                businessId: userId,
                platform: account.provider,
                metadata: { platformPostId, localPostId: postId },
              });
            }
          }
        } catch (error) {
          this.logger.warn('Failed to delete linked native post', {
            metadata: { error: String(error), platformPostId },
          });
        }
      }
    }

    if (post.groupId && post.scheduledTime) {
      await this.syncGroupOnPostDelete(post.groupId, post.scheduledTime.value, userId);
    }
    if (this.approvalCleanupService) {
      try {
        await this.approvalCleanupService.cleanupPostApprovalData(postId);
      } catch (error) {
        this.logger.warn('Approval data cleanup failed during post deletion', {
          metadata: { postId, error: (error as Error).message },
        });
      }
    }

    try {
      await this.postRepository.delete(post.id);
      this.logger.info('Local scheduled post deleted', {
        businessId: userId,
        metadata: { postId, source: 'firestore_db', groupId: post.groupId || 'none' },
      });
    } catch (error) {
      this.logger.error('Failed to delete local post from DB', {
        businessId: userId,
        metadata: { postId, error: (error as Error).message },
      });
      throw error;
    }
  }

  /**
   * Sync Schedule Group when a post is deleted
   * - Mark the corresponding time as 'cancelled'
   * - If no pending times remain, archive the group
   */
  private async syncGroupOnPostDelete(
    groupId: string,
    scheduledTime: Date,
    userId: string
  ): Promise<void> {
    try {
      const group = await this.scheduleGroupRepository.findById({ value: groupId });

      if (!group) {
        this.logger.warn('Group not found for post deletion sync', {
          metadata: { groupId },
        });
        return;
      }

      // Mark the time as cancelled
      const updatedTimes = group.scheduleTimes.map((entry) => {
        const timeDiff = Math.abs(entry.time.getTime() - scheduledTime.getTime());
        if (timeDiff < 60000) {
          // Within 1 minute
          return { ...entry, status: 'cancelled' as const };
        }
        return entry;
      });

      // Check if any pending times remain
      const pendingTimes = updatedTimes.filter((t) => t.status === 'pending');

      if (pendingTimes.length === 0) {
        // No pending times left, archive the group
        const archivedGroup = group.archive(userId);
        await this.scheduleGroupRepository.update(archivedGroup);

        this.logger.info('Group archived after last post deleted', {
          metadata: { groupId },
        });
      } else {
        // Update group with cancelled time
        const updatedGroup = group.withUpdates({ scheduleTimes: updatedTimes });
        await this.scheduleGroupRepository.update(updatedGroup);

        this.logger.info('Group time marked as cancelled', {
          metadata: { groupId, remainingPendingTimes: pendingTimes.length },
        });
      }
    } catch (error) {
      // Don't fail the delete operation if group sync fails
      this.logger.warn('Failed to sync group on post delete', {
        metadata: { groupId, error: (error as Error).message },
      });
    }
  }
}
