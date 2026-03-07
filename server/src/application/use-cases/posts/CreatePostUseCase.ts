/**
 * CreatePostUseCase
 *
 * Tạo và publish post mới lên các platforms
 *
 * Clean Architecture:
 * - Application layer Use Case
 * - Orchestrates: validation, media processing, publishing
 */

import { PLATFORM_ID_PREFIXES } from '../../../constants';
import { Post, PostId, UserId, AccountId, PostStatus, ApprovalStatus } from '../../../domain/entities/Post';
import { ScheduleGroup } from '../../../domain/entities/ScheduleGroup';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { IScheduleGroupRepository } from '../../../domain/ports/IScheduleGroupRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { IdGenerator } from '../../../domain/services/IdGenerator';
import { Media, MediaType } from '../../../domain/value-objects/Media';
import { Platform } from '../../../domain/value-objects/Platform';
import { PostContent } from '../../../domain/value-objects/PostContent';
import {
  RepeatConfig,
  calculateRepeatSchedules,
  validateRepeatConfig,
} from '../../../domain/value-objects/RepeatConfig';
import { ScheduledTime } from '../../../domain/value-objects/ScheduledTime';
import { PlatformCapabilitiesFactory } from '../../../infrastructure/adapters/platforms/PlatformCapabilities';
import { toPlatformName } from '../../../types/platform.types';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';
import { ContentPublishingService } from '../../services/ContentPublishingService';

export interface CreatePostRequest {
  readonly userId: string;
  readonly content: string;
  readonly mediaUrls: {
    url: string;
    type: string;
    mimeType?: string;
    thumbnail?: string;
    metadata?: Record<string, any>;
  }[];
  readonly targetAccountIds: string[];
  readonly scheduledAt?: Date;
  readonly platforms?: string[];
  readonly firstComment?: string; // Nội dung comment đầu tiên
  readonly platformOptions?: Record<string, any>; // Options riêng từng platform
  readonly repeatConfig?: {
    // Repeat post configuration (interval-based)
    frequency: 'daily' | 'weekly' | 'monthly';
    repeatCount: number;
  };
  readonly scheduleTimes?: Date[]; // NEW: Multi-schedule - array of exact times
  readonly lastUpdatedBy?: string; // NEW: Track who created/updated
  readonly requireApproval?: boolean; // NEW: Submit for approval instead of immediate publish
}

export interface CreatePostResult {
  readonly accountId: string;
  readonly platform: string;
  readonly success: boolean;
  readonly platformPostId?: string;
  readonly error?: string;
}

export interface CreatePostResponse {
  readonly success: boolean;
  readonly results: CreatePostResult[];
}

export class CreatePostUseCase {
  constructor(
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly postRepository: IPostRepository,
    private readonly scheduleGroupRepository: IScheduleGroupRepository,
    private readonly contentPublishingService: ContentPublishingService,
    private readonly logger: ILogger
  ) {}

  async execute(request: CreatePostRequest, requestId: string): Promise<CreatePostResponse> {
    const results: CreatePostResult[] = [];

    // Create domain Value Objects
    const content = PostContent.create(request.content);
    const media = request.mediaUrls.map((m) =>
      Media.create(
        m.url,
        m.type.includes('video') ? MediaType.VIDEO : MediaType.IMAGE,
        m.mimeType,
        m.thumbnail,
        m.metadata
      )
    );
    const scheduledTime = request.scheduledAt ? ScheduledTime.create(request.scheduledAt) : null;

    // Load accounts from repository (Hybrid: Internal ID or Provider ID)
    const accounts = await this.loadAccounts(request.userId, request.targetAccountIds, requestId);

    // --- Scheduler Logic ---
    // Hybrid approach: Use native scheduling if supported, otherwise server-side CronScheduler
    // FIX: Check for either single scheduledTime OR multi-schedule array (scheduleTimes)
    const hasSchedule =
      scheduledTime || (request.scheduleTimes && request.scheduleTimes.length > 0);

    if (hasSchedule) {
      const nativeSchedulingAccounts: typeof accounts = [];
      const serverSchedulingAccounts: typeof accounts = [];

      // Separate accounts by scheduling capability
      accounts.forEach((acc) => {
        if (PlatformCapabilitiesFactory.supportsNativeScheduling(acc.provider)) {
          nativeSchedulingAccounts.push(acc);
        } else {
          serverSchedulingAccounts.push(acc);
        }
      });

      const nativeResults: CreatePostResult[] = [];
      const serverResults: CreatePostResult[] = [];

      // 1. NATIVE SCHEDULING: Publish directly to platform with scheduledTime
      for (const account of nativeSchedulingAccounts) {
        try {
          const platformObj = Platform.fromProvider(account.provider);
          const adapter = this.adapterFactory.getAdapter(platformObj);

          const validation = adapter.validateContent(content, media);
          if (!validation.isValid) {
            nativeResults.push({
              accountId: account.id!,
              platform: account.provider,
              success: false,
              error: validation.reason || 'Validation failed',
            });
            continue;
          }
          const effectiveScheduleTime =
            scheduledTime?.value ||
            (request.scheduleTimes && request.scheduleTimes.length > 0
              ? request.scheduleTimes[0]
              : null);

          const result = await this.contentPublishingService.publish(
            account.provider,
            account.accessToken,
            content,
            media,
            {
              type: 'post',
              providerId: account.providerId,
              scheduledTime: effectiveScheduleTime, // Pass actual scheduledTime to native API
              title: undefined,
              platformOptions: request.platformOptions?.[account.provider], // NEW: Pass specific options
              postId: this.generateId(), // Generate temporary ID for idempotency
              publishAttempt: 1,
              requestId,
              businessId: account.id || 'unknown',
            }
          );

          nativeResults.push({
            accountId: account.id!,
            platform: account.provider,
            success: true,
            platformPostId: result.id,
          });

          if (request.firstComment && result.id) {
            try {
              if (adapter.postComment) {
                await adapter.postComment(result.id, request.firstComment, account.accessToken);
                this.logger.info('First comment posted (Native)', {
                  metadata: { platform: account.provider, postId: result.id },
                });
              }
            } catch (commentError) {
              this.logger.warn('Failed to post first comment', {
                metadata: { error: (commentError as Error).message },
              });
            }
          }

          this.logger.info('Post scheduled via native API', {
            requestId,
            businessId: request.userId,
            platform: account.provider,
            action: 'NativeSchedule',
            metadata: { platformPostId: result.id, scheduledTime: request.scheduledAt },
          });
        } catch (error) {
          this.logger.error(
            'Failed to schedule post natively',
            {
              requestId,
              businessId: request.userId,
              platform: account.provider,
              action: 'NativeSchedule',
            },
            error instanceof Error ? error : new Error(String(error))
          );

          nativeResults.push({
            accountId: account.id!,
            platform: account.provider,
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
          });
        }
      }

      // 2. SERVER-SIDE SCHEDULING: Save to DB for CronScheduler
      if (serverSchedulingAccounts.length > 0) {
        try {
          let timesToSchedule: Date[] = [];
          if (request.scheduleTimes && request.scheduleTimes.length > 0) {
            timesToSchedule = request.scheduleTimes;
          } else if (scheduledTime) {
            timesToSchedule = [scheduledTime.value];
          }

          if (timesToSchedule.length === 0) {
            throw new ValidationError(
              {
                requestId,
                businessId: '',
                platform: 'system',
                action: 'create_post',
                metadata: { postType: 'scheduled', providedScheduleTimes: request.scheduleTimes?.length || 0 },
              },
              'No schedule times provided for scheduled post'
            );
          }

          // Group accounts by platform for Schedule Group support
          const accountsByPlatform = new Map<string, typeof serverSchedulingAccounts>();
          serverSchedulingAccounts.forEach((acc) => {
            let platform: string | undefined = undefined;
            for (const { prefix, platformName } of PLATFORM_ID_PREFIXES) {
              if (acc.id?.startsWith(prefix)) {
                platform = platformName;
                break;
              }
            }

            if (!platform) {
              throw new DomainError({
                code: ErrorCode.INTERNAL_ERROR,
                severity: ErrorSeverity.HIGH,
                safeMessage: `Critical: Could not determine platform for account ID ${acc.id}. No matching prefix found.`,
                context: {
                  requestId,
                  businessId: acc.id || 'unknown',
                  platform: 'system',
                  action: 'create_post',
                  metadata: { accountId: acc.id, availablePrefixes: PLATFORM_ID_PREFIXES.map(p => p.prefix) },
                },
                isRecoverable: false,
              });
            }

            const list = accountsByPlatform.get(platform) || [];
            list.push(acc);
            accountsByPlatform.set(platform, list);
          });

          const createdPostIds: string[] = [];

          for (const [platform, platformAccounts] of accountsByPlatform.entries()) {
            // Generate groupId if multiple schedules
            const groupId = timesToSchedule.length >= 1 ? IdGenerator.generateGroupId() : undefined;

            // If groupId exists, create ScheduleGroup entity
            if (groupId) {
              const group = ScheduleGroup.create({
                id: { value: groupId },
                userId: request.userId,
                platform,
                content: request.content,
                scheduleTimes: timesToSchedule,
                accountIds: platformAccounts.map((acc) => acc.id!),
                timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                firstComment: request.firstComment,
                platformOptions: request.platformOptions?.[platform],
              });
              await this.scheduleGroupRepository.create(group);
            }

            for (let i = 0; i < timesToSchedule.length; i++) {
              const postId = this.generateId();
              const postScheduledTime = ScheduledTime.create(timesToSchedule[i]);

              const post = Post.create({
                id: { value: postId } as PostId,
                userId: { value: request.userId } as UserId,
                content,
                media,
                targetAccounts: platformAccounts.map((acc) => ({ value: acc.id! }) as AccountId),
                scheduledTime: postScheduledTime,
                status: PostStatus.SCHEDULED,
                firstComment: request.firstComment,
                groupId,
                lastUpdatedBy: request.lastUpdatedBy,
                approvalStatus: request.requireApproval ? ApprovalStatus.PENDING_APPROVAL : ApprovalStatus.NONE,
              });

              await this.postRepository.save(post);
              createdPostIds.push(postId);
            }
          }

          serverResults.push(
            ...serverSchedulingAccounts.map((acc) => ({
              accountId: acc.id!,
              platform: acc.provider,
              success: true,
              platformPostId: createdPostIds[0], // Return reference ID
            }))
          );

          this.logger.info('Posts and groups scheduled via unified scheduleTimes', {
            requestId,
            businessId: request.userId,
            platform: 'multi',
            action: 'ServerSchedule',
            metadata: {
              totalPosts: createdPostIds.length,
              scheduleTimes: timesToSchedule,
              accountCount: serverSchedulingAccounts.length,
            },
          });
        } catch (error) {
          this.logger.error(
            'Failed to save scheduled post',
            {
              requestId,
              businessId: request.userId,
              platform: 'multi',
              action: 'ServerSchedule',
            },
            error instanceof Error ? error : new Error(String(error))
          );

          serverResults.push(
            ...serverSchedulingAccounts.map((acc) => ({
              accountId: acc.id!,
              platform: acc.provider,
              success: false,
              error: error instanceof Error ? error.message : 'Failed to save schedule',
            }))
          );
        }
      }

      const allResults = [...nativeResults, ...serverResults];
      const allSuccess = allResults.every((r) => r.success);

      return {
        success: allSuccess,
        results: allResults,
      };
    }

    // --- Immediate Publish Logic ---

    // If approval is required, block immediate publish — save as DRAFT with PENDING_APPROVAL instead
    if (request.requireApproval) {
      const postId = this.generateId();
      const post = Post.create({
        id: { value: postId } as PostId,
        userId: { value: request.userId } as UserId,
        content,
        media,
        targetAccounts: accounts.map((acc) => ({ value: acc.id! }) as AccountId),
        scheduledTime: null,
        status: PostStatus.DRAFT,
        firstComment: request.firstComment,
        lastUpdatedBy: request.lastUpdatedBy,
        approvalStatus: ApprovalStatus.PENDING_APPROVAL,
      });

      await this.postRepository.save(post);

      this.logger.info('Post saved as draft pending approval (immediate publish blocked)', {
        requestId,
        businessId: request.userId,
        action: 'CreatePost_PendingApproval',
        metadata: { postId },
      });

      return {
        success: true,
        results: accounts.map((acc) => ({
          accountId: acc.id!,
          platform: acc.provider,
          success: true,
          platformPostId: postId,
        })),
      };
    }

    for (const account of accounts) {
      try {
        const platformObj = Platform.fromProvider(account.provider);
        const adapter = this.adapterFactory.getAdapter(platformObj);

        // Validate content
        const validation = adapter.validateContent(content, media);
        if (!validation.isValid) {
          results.push({
            accountId: account.id!,
            platform: account.provider,
            success: false,
            error: validation.reason || 'Validation failed',
          });
          continue;
        }

        // UNIFIED DISPATCH: Use ContentPublishingService for immediate publish
        // This ensures consistent strategy pattern (Post/Reel/Story) across all paths
        const result = await this.contentPublishingService.publish(
          account.provider,
          account.accessToken,
          content,
          media,
          {
            type: 'post',
            providerId: account.providerId,
            scheduledTime: null, // Always null for immediate
            platformOptions: request.platformOptions?.[account.provider],
            postId: this.generateId(), // Generate temporary ID for idempotency
            publishAttempt: 1,
            requestId,
            businessId: account.id || 'unknown',
          }
        );

        results.push({
          accountId: account.id!,
          platform: account.provider,
          success: true,
          platformPostId: result.id,
        });

        // Post first comment immediately
        if (request.firstComment && result.id) {
          try {
            if (adapter.postComment) {
              await adapter.postComment(result.id, request.firstComment, account.accessToken);
              this.logger.info('First comment posted (Immediate)', {
                metadata: { platform: account.provider, postId: result.id },
              });
            }
          } catch (commentError) {
            this.logger.warn('Failed to post first comment', {
              metadata: { error: (commentError as Error).message },
            });
          }
        }
      } catch (error) {
        this.logger.error(
          'Failed to create post',
          {
            requestId,
            businessId: request.userId,
            platform: account.provider,
            action: 'CreatePost',
          },
          error instanceof Error ? error : new Error(String(error))
        );

        results.push({
          accountId: account.id!,
          platform: account.provider,
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const allSuccess = results.every((r) => r.success);
    const anySuccess = results.some((r) => r.success);

    // Persist immediate post history
    if (anySuccess) {
      try {
        const postId = this.generateId();
        const platformIds = new Map<string, string>();
        results.forEach((r) => {
          if (r.success && r.platformPostId) {
            platformIds.set(r.accountId, r.platformPostId);
          }
        });

        const post = Post.create({
          id: { value: postId } as PostId,
          userId: { value: request.userId } as UserId,
          content,
          media,
          targetAccounts: accounts.map((acc) => ({ value: acc.id! }) as AccountId),
          scheduledTime: null,
          status: PostStatus.PUBLISHED,
          platformIds,
          firstComment: request.firstComment,
          lastUpdatedBy: request.lastUpdatedBy,
          approvalStatus: ApprovalStatus.NONE, // Published posts bypass approval
        });

        await this.postRepository.save(post);
        this.logger.info('Immediate post history saved (Server-side)', {
          requestId,
          metadata: { postId, platformIds: Object.fromEntries(platformIds) },
        });
      } catch (err) {
        this.logger.warn('Failed to save immediate post history', {
          requestId,
          metadata: { error: (err as Error).message },
        });
      }
    }

    if (allSuccess) {
      this.logger.info('Post created successfully', {
        requestId,
        businessId: request.userId,
        platform: 'multi',
        action: 'CreatePost',
        metadata: { accountCount: results.length },
      });
    }

    return {
      success: allSuccess,
      results,
    };
  }

  private async loadAccounts(userId: string, targetIds: string[], requestId: string) {
    // Fetch all user accounts to support both Internal ID and Provider ID lookup
    // Efficiently without N+1 queries or guessing providers
    const userAccounts = await this.accountRepository.findByUserId(userId);

    const validAccounts = userAccounts.filter(
      (acc) => (acc.id && targetIds.includes(acc.id)) || targetIds.includes(acc.providerId)
    );

    if (validAccounts.length === 0) {
      throw new ValidationError(
        {
          requestId,
          businessId: '',
          platform: 'system',
          action: 'load_accounts',
          metadata: { userId, targetIds, validAccountsFound: 0 },
        },
        `No valid accounts found for IDs: ${targetIds.join(', ')}`
      );
    }

    return validAccounts;
  }

  private generateId(): string {
    return IdGenerator.generatePostId();
  }
}
