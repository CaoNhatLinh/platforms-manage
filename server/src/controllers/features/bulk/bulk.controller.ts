import { Response } from 'express';
import * as fs from 'fs';
import { AuthenticatedRequest } from '../../../types';
import { BaseController } from '../../base.controller';
import { IBulkContentPort } from '../../../domain/ports/IBulkContentPort';
import { BulkContentRequest } from '../../../domain/entities/BulkContent';
import { OriginalPayload } from '../../../domain/value-objects/OriginalPayload';
import { PostId } from '../../../domain/entities/Post';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ILogger } from '../../../domain/ports/ILogger';
import { ITaskPort } from '../../../domain/ports/ITaskPort';

import * as admin from 'firebase-admin';
import { FirebasePostRepository } from '../../../infrastructure/repositories/FirebasePostRepository';
import { ConsoleLogger } from '../../../infrastructure/adapters/logging/ConsoleLogger';

export class BulkCreateController extends BaseController {
  private bulkUseCase?: IBulkContentPort;

  constructor(
    private readonly logger: ILogger,
    private readonly postRepo: IPostRepository
  ) {
    super();
  }

  setUseCase(useCase: IBulkContentPort): void {
    this.bulkUseCase = useCase;
  }
  public createBulk = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      let requestBody: BulkContentRequest;
      if (req.headers['content-type']?.includes('multipart/form-data')) {
        let parsedData = req.body.data;
        if (typeof parsedData === 'string') {
          try {
            parsedData = JSON.parse(parsedData);
          } catch (e) {
            this.sendBadRequest(res, 'Invalid JSON in data field');
            return;
          }
        }
        requestBody = parsedData;
        const files = (req as any).files as any[];
        if (files && files.length > 0) {
          files.forEach((file, i) => {
            const filePath = file.path;
            const mimeType = file.mimetype;
            const mediaType = mimeType.startsWith('video/') ? 'video' : 'image';

            const mapMediaFile = (mediaItems: any[]) => {
              if (!mediaItems) return;
              const target = mediaItems.find((m: any) => m.uploadIndex === i);
              if (target) {
                target.url = `file://${filePath}`;
                target.url_filePath = filePath;
                target.url_mimeType = mimeType;
                target.type = mediaType;
              }
            };

            if (requestBody.reels)
              requestBody.reels.forEach((r: any) => {
                if (r.media && r.media.uploadIndex === i) {
                  r.media.url = `file://${filePath}`;
                  r.media.url_filePath = filePath;
                  r.media.url_mimeType = mimeType;
                  r.media.type = mediaType;
                }
                if (r.uploadIndex === i) {
                  r.videoUrl = `file://${filePath}`;
                  r.videoUrl_filePath = filePath;
                  r.videoUrl_mimeType = mimeType;
                }
              });
            if (requestBody.posts) requestBody.posts.forEach((p: any) => mapMediaFile(p.media));
            if (requestBody.stories) requestBody.stories.forEach((s: any) => mapMediaFile(s.media));

            const mapSpecificMedia = (items: any[]) => {
              if (!items) return;
              items.forEach((item: any) => {
                if (item.platformSpecific) {
                  Object.values(item.platformSpecific).forEach((config: any) =>
                    mapMediaFile(config.media)
                  );
                }
              });
            };
            if (requestBody.posts) mapSpecificMedia(requestBody.posts);
            if (requestBody.stories) mapSpecificMedia(requestBody.stories);
          });
        }
        const processOverrides = (items: any[] | undefined) => {
          if (!items) return;
          items.forEach((item: any) => {
            const mediaArray = Array.isArray(item.media)
              ? item.media
              : item.media
                ? [item.media]
                : [];
            if (item.platformSpecific && !item.platformOverrides) {
              item.platformOverrides = Object.entries(item.platformSpecific).map(
                ([key, val]: [string, any]) => ({
                  platform: key,
                  ...val,
                })
              );
            }

            if (item.platformOverrides) {
              item.platformOverrides.forEach((override: any) => {
                if (override.media) {
                  override.media.forEach((om: any, omIndex: number) => {
                    if (!om.url || om.url.startsWith('blob:')) {
                      let match = undefined;
                      if (om.uploadIndex !== undefined) {
                        match = mediaArray.find((gm: any) => gm.uploadIndex === om.uploadIndex);
                      }
                      if (!match || !match.url_filePath) {
                        const mediaByPosition = mediaArray[omIndex];
                        if (mediaByPosition) {
                          const isRemoteUrl =
                            mediaByPosition.url?.startsWith('http://') ||
                            mediaByPosition.url?.startsWith('https://');
                          if (mediaByPosition.url_filePath || isRemoteUrl) {
                            match = mediaByPosition;
                          }
                        }
                      }
                      if (!match) {
                        if (om.id) {
                          match = mediaArray.find((gm: any) => gm.id === om.id);
                        }
                      }

                      if (match) {
                        if (match.url_filePath) {
                          om.url = match.url;
                          om.url_filePath = match.url_filePath;
                          om.url_mimeType = match.url_mimeType;
                          om.type = match.type;

                          this.logger.info(
                            `Mapped blob to file for ${override.platform}[${omIndex}]`,
                            {
                              metadata: {
                                blobUrl: 'file://...',
                                filePath: om.url_filePath?.substring(0, 80),
                                hasEditData: !!om.editData,
                                matchStrategy:
                                  om.uploadIndex !== undefined ? 'uploadIndex' : 'position',
                              },
                            }
                          );
                        } else if (
                          match.url &&
                          (match.url.startsWith('http://') || match.url.startsWith('https://'))
                        ) {
                          om.url = match.url;
                          om.type = match.type || om.type;

                          this.logger.info(
                            `Mapped blob to remote URL for ${override.platform}[${omIndex}]`,
                            {
                              metadata: {
                                remoteUrl: om.url?.substring(0, 80),
                                hasEditData: !!om.editData,
                              },
                            }
                          );
                        }
                      } else {
                        this.logger.warn(
                          `Failed to map blob URL for ${override.platform}[${omIndex}]`,
                          {
                            metadata: {
                              blobUrl: om.url,
                              omUploadIndex: om.uploadIndex,
                              itemMediaCount: item.media?.length,
                              itemMediaUploadIndices: item.media?.map((m: Record<string, unknown>) => m.uploadIndex),
                            },
                          }
                        );
                      }
                    }
                  });
                }
              });
            }
          });
        };

        processOverrides(requestBody.posts);
        processOverrides(requestBody.stories);
      } else {
        requestBody = req.body;
      }

      if (!requestBody) {
        this.sendBadRequest(res, 'Missing request body');
        return;
      }
      const parseScheduleTimes = (items: any[] | undefined) => {
        if (!items) return;
        items.forEach((item: any) => {
          if (item.scheduleTimes && Array.isArray(item.scheduleTimes)) {
            item.scheduleTimes = item.scheduleTimes.map((t: string | Date) =>
              typeof t === 'string' ? new Date(t) : t
            );
          }
          if (item.scheduledTime && typeof item.scheduledTime === 'string') {
            item.scheduledTime = new Date(item.scheduledTime);
          }
        });
      };
      parseScheduleTimes(requestBody.posts);
      parseScheduleTimes(requestBody.reels);
      parseScheduleTimes(requestBody.stories);

      const requestWithUser = { ...requestBody, userId };
      if (requestBody.posts) {
        requestBody.posts.forEach((post: any, index: number) => {
          const hasFirstComment = post.firstComment || 
            (post.platformOverrides && post.platformOverrides.some((po: any) => po.firstComment));
          
          if (hasFirstComment) {
            const firstComment = post.firstComment || 
              post.platformOverrides.find((po: any) => po.firstComment)?.firstComment;
            
            this.logger.info('Bulk request contains firstComment', {
              metadata: {
                postIndex: index,
                clientId: post.clientId,
                firstCommentLength: firstComment.length,
                firstCommentPreview: firstComment.substring(0, 50),
                source: post.firstComment ? 'post' : 'platformOverrides'
              }
            });
          } else {
            this.logger.debug('Bulk request post has no firstComment', {
              metadata: {
                postIndex: index,
                clientId: post.clientId
              }
            });
          }
        });
      }

      if (!this.bulkUseCase) {
        this.sendSuccess(res, { success: false, message: 'Bulk use case not configured' });
        return;
      }
      const taskId = await this.bulkUseCase.enqueueBulk(requestWithUser, req.id || 'unknown');

      this.sendSuccess(res, {
        taskId,
        message: 'Batch publication started in background',
      });
    } catch (error) {
      this.sendError(res, error);
    } finally {
      if ((req as any).files && Array.isArray((req as any).files)) {
        setTimeout(() => {
          (req as any).files.forEach((file: any) => {
            try {
              if (file.path && fs.existsSync(file.path)) {
                fs.unlinkSync(file.path);
              }
            } catch (err) {}
          });
        }, 300000); // Increased to 5 minutes to cover background processing
      }
    }
  };
  public getTaskStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { taskId } = req.params as { taskId: string };
      const taskPort = (this.bulkUseCase as any).taskPort as ITaskPort;

      if (!taskPort) {
        this.sendError(res, new Error('Task tracking service not available'));
        return;
      }

      const task = await taskPort.get(taskId);
      if (!task) {
        this.sendNotFound(res, 'Task not found');
        return;
      }

      this.sendSuccess(res, task);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getTaskHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.bulkUseCase) {
        this.sendSuccess(res, { success: false, message: 'Bulk use case not configured' });
        return;
      }
      const tasks = await this.bulkUseCase.getHistory(userId);
      const leanTasks = tasks.map((task) => {
        const { originalPayload, ...rest } = task as any;
        return rest;
      });

      this.sendSuccess(res, leanTasks);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public deleteTask = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { taskId } = req.params as { taskId: string };
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.bulkUseCase) {
        this.sendError(res, new Error('Bulk service not available'));
        return;
      }

      await this.bulkUseCase.deleteTask(taskId);
      this.sendSuccess(res, { success: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public clearHistory = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.bulkUseCase) {
        this.sendError(res, new Error('Bulk service not available'));
        return;
      }

      await this.bulkUseCase.clearHistory(userId);
      this.sendSuccess(res, { success: true });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public retryFailed = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const { postId, failedAccountIds, type } = req.body;
      const userId = req.user?.uid;

      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!postId || !failedAccountIds || !Array.isArray(failedAccountIds)) {
        this.sendBadRequest(res, 'Missing postId or failedAccountIds');
        return;
      }
      if (!postId || postId === 'undefined' || postId === 'null') {
        this.sendBadRequest(
          res,
          'Invalid postId - cannot retry posts that failed before database save'
        );
        return;
      }

      let payload: OriginalPayload | undefined;

      let postEntity: any = null;

      try {
        postEntity = await this.postRepo.findById({ value: postId } as PostId);
        if (postEntity && postEntity.userId.value === userId) {
          payload = postEntity.originalPayload;
        }
      } catch (error) {
        this.logger.warn('Failed to fetch post for retry', {
          metadata: {
            postId,
            error: (error as Error).message,
          },
        });
      }

      if (!payload || !postEntity) {
        this.sendNotFound(res, 'Retry data not found or unauthorized');
        return;
      }
      const entityMedia =
        type === 'story'
          ? postEntity.media
          : postEntity.media?.map((m: any) => ({
              url: m.url,
              type: m.type === 'video' ? 'video' : 'image',
              thumbnail: m.thumbnail || m.url,
              editData: m.metadata?.editData,
            })) || [];
      const rootMediaUrls = entityMedia;
      const rootContent = (type !== 'story' ? postEntity.content?.text : '') || '';
      const rootTitle = ''; // Title is in media metadata or platformOverrides
      const rootLink = (type !== 'story' ? postEntity.content?.link : '') || '';

      const retryRequest: BulkContentRequest = {
        userId,
        posts:
          payload.type === 'post'
            ? [
                {
                  title: rootTitle,
                  content: rootContent,
                  link: rootLink,
                  media: rootMediaUrls.map((m: any) => ({
                    url: m.url,
                    type: m.type,
                    thumbnail: m.thumbnail,
                    editData: m.editData,
                  })) as any,
                  platforms: [],
                  accountIds: failedAccountIds,
                  clientId: payload.clientId || postId,
                  platformOptions: payload.platformOptions,
                  platformOverrides: payload.platformOverrides?.map((po) => ({
                    platform: po.platform,
                    content: po.content,
                    title: po.title,
                    options: po.options,
                    scheduledTime: po.scheduledTime ? new Date(po.scheduledTime) : undefined,
                    editData: po.editData,
                    media: po.mediaIndices
                      ?.map((idx, i) => {
                        const baseMedia = rootMediaUrls[idx];
                        const mediaEditEntry = po.mediaEditData?.find(
                          (med: any) => med.index === idx
                        );
                        return baseMedia
                          ? {
                              url: baseMedia.url,
                              type: baseMedia.type,
                              thumbnail: baseMedia.thumbnail,
                              editData: mediaEditEntry?.editData || baseMedia.editData,
                            }
                          : null;
                      })
                      .filter(Boolean) as any,
                  })),
                },
              ]
            : [],
        reels:
          payload.type === 'reel'
            ? [
                {
                  title: rootTitle,
                  media: {
                    url: rootMediaUrls[0]?.url || '',
                    type: 'video' as const,
                    thumbnail: rootMediaUrls[0]?.thumbnail,
                  },
                  platformOptions: payload.platformOptions,
                  platforms: [],
                  accountIds: failedAccountIds,
                  clientId: payload.clientId || postId,
                },
              ]
            : [],
        stories:
          payload.type === 'story'
            ? [
                {
                  media: rootMediaUrls.map((m: any) => ({
                    url: m.url,
                    type: 'image',
                    thumbnail: m.thumbnail,
                  })),
                  platforms: [],
                  accountIds: failedAccountIds,
                  clientId: payload.clientId || postId,
                },
              ]
            : [],
      };
      if (!this.bulkUseCase) {
        this.sendSuccess(res, { success: false, message: 'Bulk use case not configured' });
        return;
      }

      const requestId = (req.headers['x-request-id'] as string) || `req_${Date.now()}`;
      const taskId = await this.bulkUseCase.enqueueBulk(retryRequest, requestId);

      this.sendSuccess(res, {
        taskId,
        message: 'Retry task queued successfully',
      });
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

const firestore = admin.firestore();
const logger = new ConsoleLogger();
const postRepo = new FirebasePostRepository(firestore);

export const bulkCreateController = new BulkCreateController(logger, postRepo);
