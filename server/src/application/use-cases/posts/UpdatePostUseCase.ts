import { Post, PostId, UserId, PostStatus, ApprovalStatus } from '../../../domain/entities/Post';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPlatformAdapter } from '../../../domain/ports/IPlatformAdapter';
import { UpdatePostCommand } from '../../../domain/ports/IPostManagerPort';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Media as MediaVO, MediaType } from '../../../domain/value-objects/Media';
import { Platform } from '../../../domain/value-objects/Platform';
import { PostContent } from '../../../domain/value-objects/PostContent';
import { ScheduledTime } from '../../../domain/value-objects/ScheduledTime';
import { PlatformCapabilitiesFactory } from '../../../infrastructure/adapters/platforms/PlatformCapabilities';
import { IMediaUseCase } from '../media/MediaUseCase';
import { RecalculateGroupStatusUseCase } from '../schedule-groups/RecalculateGroupStatusUseCase';

export interface UpdatePostRequest extends UpdatePostCommand {
  platform: string;
  userId: string;
  postId: string; // Internal Post ID
}

export interface UpdateScheduledPostRequest {
  content?: string;
  scheduledTime?: Date;
  platforms?: string[];
  mediaUrls?: string[];
  platformSpecific?: Record<string, any>;
  updateMode?: 'local' | 'native';
  lastUpdatedBy?: string;
}

export class UpdatePostUseCase {
  constructor(
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly logger: ILogger,
    private readonly mediaUseCase?: IMediaUseCase,
    private readonly recalculateGroupStatusUseCase?: RecalculateGroupStatusUseCase
  ) { }

  public async updatePost(request: UpdatePostRequest, requestId: string): Promise<void> {
    const platform = Platform.fromString(request.platform);
    const adapter = this.adapterFactory.getAdapter(platform);

    try {
      if (!adapter.updatePost) {
        throw new DomainError({
          code: ErrorCode.OPERATION_NOT_SUPPORTED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: `Platform ${request.platform} does not support post updates`,
          context: { requestId, businessId: request.userId, platform: request.platform, action: 'update_post' },
          isRecoverable: false
        });
      }
      await adapter.updatePost({
        platformPostId: request.platformPostId,
        accessToken: request.accessToken,
        message: request.message,
        isHidden: request.isHidden,
        isPinned: request.isPinned,
        scheduledTime: request.scheduledTime,
      });

      this.logger.info('Post updated successfully (native)', {
        requestId,
        businessId: request.userId,
        platform: request.platform,
        action: 'update_post',
      });
    } catch (error) {
      if ((error as any).code === ErrorCode.OPERATION_NOT_SUPPORTED) {
        this.logger.info(
          'Platform does not support update. Attempting Delete & Recreate strategy.',
          {
            requestId,
            businessId: request.userId,
            platform: request.platform,
            action: 'update_post_fallback',
          }
        );

        await this.handleDeleteAndRecreate(request, adapter, requestId);
      } else {
        this.logger.error(
          'Failed to update post',
          {
            requestId,
            businessId: request.userId,
            platform: request.platform,
            action: 'update_post',
          },
          error as Error
        );
        throw error;
      }
    }
  }

  public async updateSchedule(userId: string, postId: string, scheduledTime: Date): Promise<void> {
    const post = await this.postRepository.findById({ value: postId } as PostId);

    if (!post || post.userId.value !== userId) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'posts', action: 'update_schedule' },
        'Post not found or access denied'
      );
    }

    const allowedStatuses = [PostStatus.SCHEDULED, PostStatus.PAUSED];
    if (!allowedStatuses.includes(post.status)) {
      throw new DomainError({
        code: ErrorCode.VALIDATION_FAILED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Cannot reschedule post with status "${post.status}". Only posts with status SCHEDULED or PAUSED can be rescheduled.`,
        context: { requestId: '', businessId: postId, platform: 'posts', action: 'update_schedule', metadata: { currentStatus: post.status } },
        isRecoverable: false
      });
    }
    const minTime = new Date(Date.now() + 10 * 60 * 1000);
    if (scheduledTime < minTime) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'posts', action: 'update_schedule' },
        'Scheduled time must be at least 10 minutes from now'
      );
    }
    const newScheduledTime = ScheduledTime.create(scheduledTime);

    const shouldDetach = false;
    const rescheduledPost = post.reschedule(newScheduledTime, shouldDetach);
    await this.postRepository.save(rescheduledPost);

    if (post.groupId) {
      if (this.recalculateGroupStatusUseCase) {
        try {
          await this.recalculateGroupStatusUseCase.execute(post.groupId, 'reschedule-update');
        } catch (groupError) { }
      }
    }
    if (rescheduledPost.platformIds && rescheduledPost.platformIds.size > 0) {
      for (const [platformKey, platformPostId] of rescheduledPost.platformIds.entries()) {
        try {
          const accounts = await this.accountRepository.findByUserId(userId);
          const account = accounts.find(
            (acc: any) => acc.id === platformKey || acc.provider === platformKey
          );

          if (account && PlatformCapabilitiesFactory.supportsNativeScheduling(account.provider)) {
            const platform = Platform.fromString('facebook');
            const adapter = this.adapterFactory.getAdapter(platform);

            if (adapter.updatePost) {
              await adapter.updatePost({
                platformPostId,
                accessToken: account.accessToken,
                scheduledTime,
                messagingOptions: undefined,
              } as any);

              this.logger.info(`Updated external schedule`, {
                businessId: userId,
                platform: account.provider,
                metadata: { platformPostId, newTime: scheduledTime },
              });
            }
          }
        } catch (error) {
          this.logger.warn(`Failed to update external schedule`, {
            businessId: userId,
            platform: platformKey,
            metadata: { error: String(error) },
          });
        }
      }
    }
  }

  private async handleDeleteAndRecreate(
    request: UpdatePostRequest,
    adapter: IPlatformAdapter,
    requestId: string
  ): Promise<void> {
    const originalPost = await this.postRepository.findById({ value: request.postId } as PostId);
    if (!originalPost) {
      throw new ValidationError(
        { requestId, businessId: request.userId, platform: 'posts', action: 'update_post' },
        `Original post not found: ${request.postId}`
      );
    }
    try {
      if (adapter.deletePost) {
        await adapter.deletePost(request.platformPostId, request.accessToken);
      }
    } catch (delError) {
      this.logger.warn('Failed to delete old post during recreate', {
        requestId,
        businessId: request.userId,
        platform: request.platform,
        action: 'delete_old_post_recreate',
        metadata: { error: (delError as Error).message },
      });
    }
    const newContent = request.message
      ? PostContent.create(request.message, originalPost.content.link)
      : originalPost.content;

    const result = await adapter.publish(
      {
        content: newContent,
        media: originalPost.media,
        accessToken: request.accessToken,
        targetId: request.platformPostId,
        scheduledTime: null,
      },
      requestId,
      request.userId
    );

    this.logger.info('Post recreated successfully', {
      requestId,
      businessId: request.userId,
      platform: request.platform,
      action: 'recreate_post',
      metadata: { newPlatformPostId: result.platformPostId },
    });
  }

  public async updateScheduledPost(
    userId: string,
    postId: string,
    request: UpdateScheduledPostRequest
  ): Promise<any> {
    const { content, scheduledTime, mediaUrls, platformSpecific, updateMode = 'local' } = request;
    const post = await this.postRepository.findById({ value: postId } as PostId);
    if (!post || post.userId.value !== userId) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'posts', action: 'update_scheduled_post' },
        'Post not found or access denied'
      );
    }
    let processedMedia = post.media;

    if (mediaUrls && mediaUrls.length > 0) {
      processedMedia = mediaUrls.map((urlItem: string | any, index: number) => {
        const url = typeof urlItem === 'string' ? urlItem : urlItem.url;
        const isVideo =
          /\.(mp4|mov|avi|webm)$/i.test(url) ||
          (typeof urlItem === 'object' && urlItem.type === 'video');
        const itemEditData = typeof urlItem === 'object' ? urlItem.editData : undefined;

        return MediaVO.create(
          url,
          isVideo ? MediaType.VIDEO : MediaType.IMAGE,
          isVideo ? 'video/mp4' : 'image/jpeg',
          undefined,
          itemEditData ? { editData: itemEditData } : undefined
        );
      });
    }
    const updatedContent = content ? PostContent.create(content, post.content.link) : post.content;
    const updatedScheduledTime = scheduledTime
      ? ScheduledTime.create(scheduledTime)
      : post.scheduledTime;
    let updatedOriginalPayload = post.originalPayload;
    if (platformSpecific && Object.keys(platformSpecific).length > 0) {
      const existingOverrides = post.originalPayload?.platformOverrides || [];
      const newOverrides = Object.entries(platformSpecific).map(
        ([platform, config]: [string, any]) => ({
          platform,
          content: config.content,
          title: config.title,
          options: config.options,
          editData: config.editData,
          mediaEditData: config.media
            ?.map((m: any, i: number) => (m.editData ? { index: i, editData: m.editData } : null))
            .filter(Boolean),
        })
      );
      const mergedOverrides = [...existingOverrides];
      for (const newOverride of newOverrides) {
        const existingIndex = mergedOverrides.findIndex((o) => o.platform === newOverride.platform);
        if (existingIndex >= 0) {
          mergedOverrides[existingIndex] = { ...mergedOverrides[existingIndex], ...newOverride };
        } else {
          mergedOverrides.push(newOverride);
        }
      }

      updatedOriginalPayload = {
        ...post.originalPayload,
        platformOverrides: mergedOverrides.length > 0 ? mergedOverrides : undefined,
      } as any;
    }
    let updatedPost = post;
    if (content) {
      updatedPost = updatedPost.updateContent(updatedContent, true, userId);
    }
    if (processedMedia !== post.media) {
      updatedPost = updatedPost.updateMedia(processedMedia, userId);
    }
    if (scheduledTime) {
      updatedPost = updatedPost.reschedule(updatedScheduledTime!, false, userId);
    }
    if (updatedOriginalPayload !== post.originalPayload) {
      updatedPost = Post.create({
        id: updatedPost.id,
        userId: updatedPost.userId,
        content: updatedPost.content,
        media: updatedPost.media,
        targetAccounts: updatedPost.targetAccounts,
        scheduledTime: updatedPost.scheduledTime,
        platform: updatedPost.platform,
        platformIds: updatedPost.platformIds,
        idempotencyKey: updatedPost.idempotencyKey,
        publishAttempts: updatedPost.publishAttempts,
        status: updatedPost.status,
        originalPayload: updatedOriginalPayload,
        firstComment: (updatedPost as any).firstComment,
        groupId: updatedPost.groupId,
        contentSource: updatedPost.contentSource,
        isDetachedSchedule: updatedPost.isDetachedSchedule,
        displayTimezone: updatedPost.displayTimezone,
        lastUpdatedBy: userId,
      });
    }

    const contentChanged = !!(content || processedMedia !== post.media);
    if (contentChanged && (
      post.approvalStatus === ApprovalStatus.APPROVED ||
      post.approvalStatus === ApprovalStatus.PENDING_APPROVAL ||
      post.approvalStatus === ApprovalStatus.REVISION_REQUESTED
    )) {
      updatedPost = updatedPost.resetApprovalForEdit();
      this.logger.info('Post approval status reverted to PENDING after content edit', {
        businessId: userId,
        action: 'approval_reset_on_edit',
        metadata: { postId, previousApproval: post.approvalStatus },
      });
    }

    await this.postRepository.save(updatedPost);

    if (updateMode === 'native' && updatedPost.platformIds && updatedPost.platformIds.size > 0) {
      for (const [platformKey, platformPostId] of updatedPost.platformIds.entries()) {
        try {
          const accounts = await this.accountRepository.findByUserId(userId);
          const account = accounts.find(
            (acc: any) => acc.id === platformKey || acc.provider === platformKey
          );

          if (account && PlatformCapabilitiesFactory.supportsNativeScheduling(account.provider)) {
            const platform = Platform.fromString('facebook');
            const adapter = this.adapterFactory.getAdapter(platform);
            const platformData = platformSpecific?.[account.provider] || {};

            if (adapter.updatePost) {
              await adapter.updatePost({
                platformPostId,
                accessToken: account.accessToken,
                message: updatedContent.text,
                scheduledTime: updatedScheduledTime?.value,
                messagingOptions: undefined,
              } as any);

              this.logger.info(`Updated native scheduled post`, {
                businessId: userId,
                platform: account.provider,
                metadata: {
                  platformPostId,
                  content,
                  scheduledTime,
                  hasEditData: !!platformData.editData,
                },
              });
            }
          }
        } catch (error) {
          this.logger.warn(`Failed to update native scheduled post`, {
            businessId: userId,
            platform: platformKey,
            metadata: { error: String(error) },
          });
        }
      }
    }

    return {
      postId: updatedPost.id.value,
      content: updatedContent.text,
      media: processedMedia.map((m) => ({ url: m.url, type: m.type })),
      scheduledTime: updatedScheduledTime,
      isDetachedSchedule: updatedPost.isDetachedSchedule,
      contentSource: updatedPost.contentSource,
      updateMode,
    };
  }
}
