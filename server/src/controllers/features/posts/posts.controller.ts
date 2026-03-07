
import { Response } from 'express';

import { MediaUseCase, UploadedFile } from '../../../application/use-cases/media/MediaUseCase';
import { CreatePostUseCase } from '../../../application/use-cases/posts/CreatePostUseCase';
import { DeletePostUseCase } from '../../../application/use-cases/posts/DeletePostUseCase';
import { DuplicatePostUseCase } from '../../../application/use-cases/posts/DuplicatePostUseCase';
import {
  GetPostsUseCase,
  GetPostsOptions,
} from '../../../application/use-cases/posts/GetPostsUseCase';
import { PublishNowUseCase } from '../../../application/use-cases/posts/PublishNowUseCase';
import { SyncStoriesUseCase } from '../../../application/use-cases/posts/SyncStoriesUseCase';
import { UpdatePostStatusUseCase } from '../../../application/use-cases/posts/UpdatePostStatusUseCase';
import { UpdatePostUseCase } from '../../../application/use-cases/posts/UpdatePostUseCase';
import { AuthenticatedRequest } from '../../../types';
import { createLogger } from '../../../utils/logger';
import { BaseController } from '../../base.controller';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '../../../domain/errors';
import { db } from '../../../config/firebase.config';
import { ApprovalStatus, Post } from '../../../domain/entities/Post';
import { IPostRepository } from '../../../domain/ports/IPostRepository';

export class PostsController extends BaseController {
  private readonly logger = createLogger('PostsController');
  private createPostUseCase?: CreatePostUseCase;
  private getPostsUseCase?: GetPostsUseCase;
  private deletePostUseCase?: DeletePostUseCase;
  private updatePostUseCase?: UpdatePostUseCase;
  private syncStoriesUseCase?: SyncStoriesUseCase;
  private publishNowUseCase?: PublishNowUseCase;
  private updatePostStatusUseCase?: UpdatePostStatusUseCase;
  private duplicatePostUseCase?: DuplicatePostUseCase;
  private mediaUseCase?: MediaUseCase;
  private postRepository?: IPostRepository;

  public setUseCases(
    createPost: CreatePostUseCase,
    getPosts: GetPostsUseCase,
    deletePost: DeletePostUseCase,
    updatePost: UpdatePostUseCase,
    media: MediaUseCase,
    syncStories: SyncStoriesUseCase,
    publishNow: PublishNowUseCase,
    updatePostStatus: UpdatePostStatusUseCase,
    duplicatePost: DuplicatePostUseCase,
    postRepository?: IPostRepository
  ): void {
    this.createPostUseCase = createPost;
    this.getPostsUseCase = getPosts;
    this.deletePostUseCase = deletePost;
    this.updatePostUseCase = updatePost;
    this.mediaUseCase = media;
    this.syncStoriesUseCase = syncStories;
    this.publishNowUseCase = publishNow;
    this.updatePostStatusUseCase = updatePostStatus;
    this.duplicatePostUseCase = duplicatePost;
    this.postRepository = postRepository;
  }

  public createPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      let {
        content,
        message,
        socialAccountIds,
        scheduleTime,
        scheduledTime, // Alias
        scheduleTimes, // NEW: Multi-schedule array
        mediaUrls,
        platformSpecific,
        isReel,
        reelTitle,
        link,
        firstComment, // First comment sau khi publish
      } = req.body;

      if (typeof socialAccountIds === 'string') {
        try {
          socialAccountIds = JSON.parse(socialAccountIds);
        } catch {
          /* ignore */
        }
      }
      if (typeof platformSpecific === 'string') {
        try {
          platformSpecific = JSON.parse(platformSpecific);
        } catch {
          /* ignore */
        }
      }
      if (typeof mediaUrls === 'string') {
        try {
          mediaUrls = JSON.parse(mediaUrls);
        } catch {
          /* ignore */
        }
      }

      if (!socialAccountIds?.length) {
        this.sendBadRequest(res, 'At least one social account is required');
        return;
      }

      if (!this.createPostUseCase || !this.mediaUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }
      const normalizedMediaUrls: { url: string; type: string; mimeType?: string }[] = Array.isArray(
        mediaUrls
      )
        ? mediaUrls.map((m: any) => (typeof m === 'string' ? { url: m, type: 'image' } : m))
        : [];

      interface MulterFile {
        filename: string;
        originalname: string;
        mimetype: string;
        size: number;
        path: string;
      }
      const uploadedFiles = (req as any).files as MulterFile[] | undefined;
      if (uploadedFiles && uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
          try {
            const fileInput: UploadedFile = {
              filename: file.filename,
              originalName: file.originalname,
              mimeType: file.mimetype,
              size: file.size,
              path: file.path,
            };
            const result = await this.mediaUseCase.upload(userId, fileInput);
            normalizedMediaUrls.push({
              url: result.url,
              type: result.type,
              mimeType: file.mimetype,
            });
          } catch (err) {
            this.logger.error('Media upload error detail', {
              requestId: req.id || 'unknown',
              businessId: userId,
              action: 'uploadMedia',
              platform: 'api',
              metadata: {
                filename: file.originalname,
                error: err instanceof Error ? err.message : String(err),
              },
            });
            throw new DomainError({
              code: ErrorCode.PLATFORM_ERROR,
              severity: ErrorSeverity.HIGH,
              safeMessage: `Failed to upload media: ${file.originalname}. Details: ${(err as Error).message}`,
              context: {
                requestId: req.id || 'unknown',
                businessId: userId,
                platform: 'storage',
                action: 'upload_media',
                metadata: {
                  filename: file.originalname,
                  error: err instanceof Error ? err.message : String(err),
                },
                originalError: err instanceof Error ? err.message : String(err),
              },
              isRecoverable: false,
            });
          }
        }
      }
      let parsedScheduleTimes: Date[] | undefined = undefined;
      if (scheduleTimes) {
        if (typeof scheduleTimes === 'string') {
          try {
            const parsed = JSON.parse(scheduleTimes);
            parsedScheduleTimes = Array.isArray(parsed)
              ? parsed.map((t: string) => new Date(t))
              : undefined;
          } catch {
            /* ignore */
          }
        } else if (Array.isArray(scheduleTimes)) {
          parsedScheduleTimes = scheduleTimes.map((t: string) => new Date(t));
        }
      }

      const result = await this.createPostUseCase.execute(
        {
          userId,
          content: content || message || '', // Fallback
          mediaUrls: normalizedMediaUrls,
          targetAccountIds: socialAccountIds,
          scheduledAt: scheduleTime
            ? new Date(scheduleTime)
            : scheduledTime
              ? new Date(scheduledTime)
              : undefined,
          lastUpdatedBy: userId,
          scheduleTimes: parsedScheduleTimes, // Multi-schedule times
          platforms: [],
          firstComment,
          platformOptions: platformSpecific,
          requireApproval: req.body.requireApproval ?? false,
        },
        req.id || 'unknown_req'
      );

      if (result.success) {
        this.sendCreated(res, result);
      } else {
        const hasSuccess = result.results.some((r) => r.success);
        if (hasSuccess) {
          this.sendCreated(res, result);
        } else {
          this.sendError(res, new Error(result.results[0]?.error || 'Failed to create post'));
        }
      }
    } catch (error) {
      this.sendError(res, error);
    }
  };

  private parseOptions(req: AuthenticatedRequest): GetPostsOptions {
    return {
      accountId: req.query.accountId as string,
      accountIds: req.query.accountIds
        ? Array.isArray(req.query.accountIds)
          ? (req.query.accountIds as string[])
          : [req.query.accountIds as string]
        : undefined,
      platform: req.query.platform as string,
      status: req.query.status as string,
      type: req.query.type as 'post' | 'reel' | 'story',
      startDate: req.query.startDate ? new Date(req.query.startDate as string) : undefined,
      endDate: req.query.endDate ? new Date(req.query.endDate as string) : undefined,
      page: parseInt(req.query.page as string) || 1,
      limit: parseInt(req.query.limit as string) || 20,
      cursor: req.query.cursor as string,
      includeStats: req.query.includeStats !== 'false',
      search: req.query.search as string,
      approvalStatus: req.query.approvalStatus as string,
    };
  }
  public getPosts = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const options = this.parseOptions(req);

      if (!this.getPostsUseCase) {
        this.sendError(res, new Error('GetPostsUseCase not initialized'));
        return;
      }

      const result = await this.getPostsUseCase.execute(userId, options);
      this.sendPaginated(res, result.data, result.meta);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getScheduledPosts = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const options = this.parseOptions(req);
      options.status = 'scheduled';

      if (!this.getPostsUseCase) {
        this.sendError(res, new Error('GetPostsUseCase not initialized'));
        return;
      }

      const result = await this.getPostsUseCase.execute(userId, options);
      this.sendPaginated(res, result.data, result.meta);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getPostById = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.getPostsUseCase) {
        this.sendError(res, new Error('GetPostsUseCase not initialized'));
        return;
      }

      const post = await this.getPostsUseCase.getPostById(userId, req.params.id as string);
      if (!post) {
        this.sendNotFound(res, 'Post not found');
        return;
      }
      this.sendSuccess(res, post);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getPostFirstComment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.getPostsUseCase) {
        this.sendError(res, new Error('GetPostsUseCase not initialized'));
        return;
      }

      const post = await this.getPostsUseCase.getPostById(userId, req.params.id as string);
      if (!post) {
        this.sendNotFound(res, 'Post not found');
        return;
      }
      const firstCommentData = {
        hasFirstComment: post.hasFirstComment || false,
        firstComment: post.hasFirstComment ? {
          text: post.firstComment?.text || '',
          posted: post.firstComment?.posted || false,
          commentId: post.firstComment?.commentId || null,
          media: post.firstComment?.media || []
        } : null
      };

      this.sendSuccess(res, firstCommentData);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getPostEngagement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.getPostsUseCase) {
        this.sendError(res, new Error('GetPostsUseCase not initialized'));
        return;
      }

      const post = await this.getPostsUseCase.getPostById(userId, req.params.id as string);
      if (!post) {
        this.sendNotFound(res, 'Post not found');
        return;
      }

      const engagement = post.engagement || { likes: 0, comments: 0, shares: 0, views: 0 };

      const response = {
        reach: engagement.views,
        reaction: engagement.likes,
        comment: engagement.comments,
      };

      this.sendSuccess(res, response);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public deletePost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.deletePostUseCase) {
        this.sendError(res, new Error('DeletePostUseCase not initialized'));
        return;
      }

      const postId = req.params.id as string;
      if (postId.startsWith('fb_')) {
        const parts = postId.split('_');
        if (parts.length < 3) {
          this.sendBadRequest(res, 'Invalid Facebook post ID format');
          return;
        }

        const pageId = parts[1];
        const platformPostId = parts.slice(1).join('_'); // PageId_postId
        const { container } = await import('../../../infrastructure/di/container');
        const accounts = await container.accountRepository.findByUserId(userId);
        const fbAccount = accounts.find(
          (acc: any) => acc.providerId === pageId && acc.provider === 'facebook_page'
        );

        if (!fbAccount) {
          this.sendNotFound(res, 'Facebook account not found or access denied');
          return;
        }
        await this.deletePostUseCase.deletePost(
          {
            platform: 'facebook',
            platformPostId,
            accessToken: fbAccount.accessToken,
            userId,
          },
          `delete_${Date.now()}`
        );

        this.sendSuccess(res, null, 'Facebook post deleted');
        return;
      }
      if (postId.startsWith('ig_')) {
        this.sendBadRequest(res, 'Instagram does not support deleting posts via API');
        return;
      }
      await this.deletePostUseCase.deleteLocalPost(userId, postId);
      this.sendSuccess(res, null, 'Post deleted');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public updatePostSchedule = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { scheduledTime } = req.body;
      if (!scheduledTime) {
        this.sendBadRequest(res, 'Scheduled time is required (scheduledTime)');
        return;
      }

      const newTime = new Date(scheduledTime);
      if (newTime < new Date(Date.now() + 10 * 60 * 1000)) {
        this.sendBadRequest(res, 'Must be at least 10 minutes from now');
        return;
      }

      if (!this.updatePostUseCase) {
        this.sendError(res, new Error('UpdatePostUseCase not initialized'));
        return;
      }

      await this.updatePostUseCase.updateSchedule(userId, req.params.id as string, newTime);
      this.sendSuccess(res, { scheduledTime: newTime }, 'Rescheduled');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public publishNow = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.id as string;

      if (!this.publishNowUseCase) {
        this.sendError(res, new Error('PublishNowUseCase not initialized'));
        return;
      }

      const result = await this.publishNowUseCase.execute(userId, postId, req.id || 'unknown');
      this.sendSuccess(res, result.post, 'Post published successfully');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public updatePostStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.id as string;
      const { status } = req.body;

      if (!status) {
        this.sendBadRequest(res, 'Status is required');
        return;
      }

      if (!this.updatePostStatusUseCase) {
        this.sendError(res, new Error('UpdatePostStatusUseCase not initialized'));
        return;
      }

      const result = await this.updatePostStatusUseCase.execute(
        userId,
        postId,
        status,
        req.id || 'unknown'
      );
      this.sendSuccess(res, result, 'Post status updated');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public duplicate = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.id as string;

      if (!this.duplicatePostUseCase) {
        this.sendError(res, new Error('DuplicatePostUseCase not initialized'));
        return;
      }

      const newPost = await this.duplicatePostUseCase.execute(postId, userId);
      this.sendCreated(res, newPost, 'Post duplicated successfully');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public updateScheduledPost = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const postId = req.params.id as string;
      let {
        content,
        scheduledTime,
        platforms,
        mediaUrls,
        platformSpecific,
        updateMode = 'local',
      } = req.body;
      if (typeof platforms === 'string') {
        try {
          platforms = JSON.parse(platforms);
        } catch {
          /* ignore */
        }
      }
      if (typeof mediaUrls === 'string') {
        try {
          mediaUrls = JSON.parse(mediaUrls);
        } catch {
          /* ignore */
        }
      }
      if (typeof platformSpecific === 'string') {
        try {
          platformSpecific = JSON.parse(platformSpecific);
        } catch {
          /* ignore */
        }
      }
      if (scheduledTime) {
        const newTime = new Date(scheduledTime);
        if (newTime < new Date(Date.now() + 10 * 60 * 1000)) {
          this.sendBadRequest(res, 'Scheduled time must be at least 10 minutes from now');
          return;
        }
      }

      if (!this.updatePostUseCase || !this.mediaUseCase) {
        this.sendError(res, new Error('Use cases not initialized'));
        return;
      }
      const uploadedFiles = (req as any).files as any[] | undefined;
      const newMediaUrls: string[] = [];

      if (uploadedFiles && uploadedFiles.length > 0) {
        for (const file of uploadedFiles) {
          try {
            const result = await this.mediaUseCase.upload(userId, {
              filename: file.filename,
              originalName: file.originalname,
              mimeType: file.mimetype,
              size: file.size,
              path: file.path,
            });
            newMediaUrls.push(result.url);
          } catch (err) {
            this.logger.error('Media upload error during update', {
              requestId: req.id || 'unknown',
              businessId: userId,
              action: 'updateScheduledPost',
              metadata: {
                filename: file.originalname,
                error: err instanceof Error ? err.message : String(err),
              },
            });
            throw new DomainError({
              code: ErrorCode.PLATFORM_ERROR,
              severity: ErrorSeverity.HIGH,
              safeMessage: `Failed to upload media: ${file.originalname}`,
              context: {
                requestId: req.id || 'unknown',
                businessId: userId,
                platform: 'storage',
                action: 'upload_media_update',
                metadata: {
                  filename: file.originalname,
                  error: err instanceof Error ? err.message : String(err),
                },
                originalError: err instanceof Error ? err.message : String(err),
              },
              isRecoverable: false,
            });
          }
        }
      }
      const existingUrls = Array.isArray(mediaUrls) ? mediaUrls : [];
      const allMediaUrls = [...newMediaUrls, ...existingUrls];

      const result = await this.updatePostUseCase.updateScheduledPost(userId, postId, {
        content,
        scheduledTime: scheduledTime ? new Date(scheduledTime) : undefined,
        platforms,
        mediaUrls: allMediaUrls,
        platformSpecific,
        updateMode: updateMode as 'local' | 'native',
      });

      this.sendSuccess(res, result, 'Scheduled post updated successfully');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public syncStories = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.syncStoriesUseCase) {
        this.sendError(res, new Error('SyncStoriesUseCase not initialized'));
        return;
      }

      this.logger.info('Syncing stories from platform', {
        businessId: userId,
        requestId: req.headers['x-request-id'] as string,
      });

      const result = await this.syncStoriesUseCase.execute(userId);

      this.sendSuccess(res, result, 'Stories synced successfully');
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getDrafts = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const options = this.parseOptions(req);
      options.status = 'draft';

      if (!this.getPostsUseCase) {
        this.sendError(res, new Error('GetPostsUseCase not initialized'));
        return;
      }

      const result = await this.getPostsUseCase.execute(userId, options);
      this.sendPaginated(res, result.data, result.meta);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public deleteDrafts = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }
      const result = await this.getPostsUseCase!.execute(userId, {
        status: 'draft',
        page: 1,
        limit: 1000,
      }); // Large limit to get all
      const drafts = result.data;
      const deletePromises = drafts.map((draft) =>
        this.deletePostUseCase!.deleteLocalPost(userId, draft.id)
      );
      await Promise.all(deletePromises);

      this.sendSuccess(
        res,
        { deletedCount: drafts.length },
        `${drafts.length} draft posts deleted successfully`
      );
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public bulkUpdateApproval = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { postIds, approvalStatus } = req.body;

      if (!Array.isArray(postIds) || postIds.length === 0) {
        this.sendBadRequest(res, 'postIds must be a non-empty array');
        return;
      }

      if (!approvalStatus) {
        this.sendBadRequest(res, 'approvalStatus is required');
        return;
      }

      const validStatuses: Record<string, string> = {
        APPROVED: 'approve',
        PENDING_APPROVAL: 'submitForApproval',
        REVISION_REQUESTED: 'requestRevision',
        REJECTED: 'reject',
        DRAFT: 'reset', // Reset approval back to NONE
      };

      const normalizedStatus = approvalStatus.toUpperCase();
      if (!validStatuses[normalizedStatus]) {
        this.sendBadRequest(
          res,
          `Invalid approvalStatus. Must be one of: ${Object.keys(validStatuses).join(', ')}`
        );
        return;
      }

      this.logger.info('Bulk updating approval status', {
        requestId: req.id || 'unknown',
        businessId: userId,
        action: 'bulkUpdateApproval',
        metadata: { postIds, approvalStatus, count: postIds.length },
      });

      const results: { id: string; success: boolean; error?: string }[] = [];
      if (this.postRepository) {
        for (const postId of postIds) {
          try {
            const post = await this.postRepository.findById({ value: postId });
            if (!post) {
              results.push({ id: postId, success: false, error: 'Post not found' });
              continue;
            }
            if (post.userId.value !== userId) {
              results.push({ id: postId, success: false, error: 'Access denied' });
              continue;
            }

            let updatedPost;
            try {
              switch (normalizedStatus) {
                case 'APPROVED':
                  updatedPost = post.approve(userId);
                  break;
                case 'PENDING_APPROVAL':
                  updatedPost = post.submitForApproval();
                  break;
                case 'REVISION_REQUESTED':
                  updatedPost = post.requestRevision(userId);
                  break;
                case 'REJECTED':
                  updatedPost = post.reject(userId);
                  break;
                case 'DRAFT':
                  updatedPost = Post.create({
                    ...this.extractPostParams(post),
                    approvalStatus: ApprovalStatus.NONE,
                  });
                  break;
                default:
                  results.push({ id: postId, success: false, error: `Unknown status: ${normalizedStatus}` });
                  continue;
              }
            } catch (domainError) {
              results.push({
                id: postId,
                success: false,
                error: domainError instanceof Error ? domainError.message : 'Domain validation failed',
              });
              continue;
            }

            await this.postRepository.save(updatedPost);
            results.push({ id: postId, success: true });
          } catch (err) {
            results.push({
              id: postId,
              success: false,
              error: err instanceof Error ? err.message : 'Unknown error',
            });
          }
        }
      } else {
        const batch = db.batch();
        for (const postId of postIds) {
          try {
            const docRef = db.collection('posts').doc(postId);
            const doc = await docRef.get();

            if (!doc.exists) {
              results.push({ id: postId, success: false, error: 'Post not found' });
              continue;
            }

            const data = doc.data();
            if (data?.userId !== userId) {
              results.push({ id: postId, success: false, error: 'Access denied' });
              continue;
            }

            const mappedApprovalStatus =
              normalizedStatus === 'DRAFT' ? 'none' : normalizedStatus.toLowerCase();
            batch.update(docRef, {
              approvalStatus: mappedApprovalStatus,
              updatedAt: new Date(),
            });
            results.push({ id: postId, success: true });
          } catch (err) {
            results.push({
              id: postId,
              success: false,
              error: err instanceof Error ? err.message : 'Unknown error',
            });
          }
        }
        await batch.commit();
      }

      const successCount = results.filter((r) => r.success).length;
      this.sendSuccess(
        res,
        { results, successCount, totalCount: postIds.length },
        `${successCount}/${postIds.length} posts updated`
      );
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public bulkRetry = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { postIds } = req.body;

      if (!Array.isArray(postIds) || postIds.length === 0) {
        this.sendBadRequest(res, 'postIds must be a non-empty array');
        return;
      }

      this.logger.info('Bulk retrying failed posts', {
        requestId: req.id || 'unknown',
        businessId: userId,
        action: 'bulkRetry',
        metadata: { postIds, count: postIds.length },
      });

      if (!this.publishNowUseCase) {
        this.sendError(res, new Error('PublishNowUseCase not initialized'));
        return;
      }

      const results: { id: string; success: boolean; error?: string }[] = [];

      for (const postId of postIds) {
        try {
          const docRef = db.collection('posts').doc(postId);
          const doc = await docRef.get();

          if (!doc.exists) {
            results.push({ id: postId, success: false, error: 'Post not found' });
            continue;
          }

          const data = doc.data();
          if (data?.userId !== userId) {
            results.push({ id: postId, success: false, error: 'Access denied' });
            continue;
          }

          const postStatus = data?.status;
          if (postStatus !== 'failed' && postStatus !== 'warning') {
            results.push({ id: postId, success: false, error: `Cannot retry post with status: ${postStatus}` });
            continue;
          }

          await this.publishNowUseCase.execute(userId, postId, req.id || 'unknown');
          results.push({ id: postId, success: true });
        } catch (err) {
          results.push({
            id: postId,
            success: false,
            error: err instanceof Error ? err.message : 'Unknown error',
          });
        }
      }

      const successCount = results.filter((r) => r.success).length;
      this.sendSuccess(
        res,
        { results, successCount, totalCount: postIds.length },
        `${successCount}/${postIds.length} posts retried`
      );
    } catch (error) {
      this.sendError(res, error);
    }
  };
  private extractPostParams(post: Post) {
    return {
      id: post.id,
      userId: post.userId,
      content: post.content,
      media: post.media,
      targetAccounts: post.targetAccounts,
      scheduledTime: post.scheduledTime,
      status: post.status,
      engagement: post.engagement,
      platform: post.platform,
      platformIds: post.platformIds,
      idempotencyKey: post.idempotencyKey,
      publishAttempts: post.publishAttempts,
      originalPayload: post.originalPayload,
      firstComment: post.firstComment,
      firstCommentPosted: post.firstCommentPosted,
      firstCommentId: post.firstCommentId,
      repeatConfig: post.repeatConfig,
      groupId: post.groupId,
      contentSource: post.contentSource,
      isDetachedSchedule: post.isDetachedSchedule,
      displayTimezone: post.displayTimezone,
      createdAt: post.createdAt,
      updatedAt: post.updatedAt,
      lastUpdatedBy: post.lastUpdatedBy,
    };
  }
}
export const postsController = new PostsController();
