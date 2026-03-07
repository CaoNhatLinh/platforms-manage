import {
  DomainError,
  TokenError,
  RateLimitError,
  PublishingError,
} from '@domain/errors/DomainError';
import { ILogger } from '@domain/ports/ILogger';
import { APIErrorInterceptor } from '@infrastructure/adapters/logging/ErrorInterceptor';
import { RetryPolicy, DEFAULT_RETRY_POLICY } from '@resilience/RetryPolicy';
import { META_GRAPH_API } from '../../../../constants';

import { FB_CONSTANTS } from './constants';
import { FacebookAPIResponse } from './types';

export class FacebookClient {
  private readonly errorInterceptor: APIErrorInterceptor;
  private readonly REQUEST_TIMEOUT = 30000;
  private readonly retryPolicy: RetryPolicy;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl: string = META_GRAPH_API.BASE_URL
  ) {
    this.errorInterceptor = new APIErrorInterceptor(logger);
    this.retryPolicy = new RetryPolicy(logger, {
      ...DEFAULT_RETRY_POLICY,
      maxRetries: 3, // Facebook-specific retry count
    });
  }

  public async postFeed(pageId: string, payload: any, accessToken: string): Promise<string> {
    const url = `${this.baseUrl}/${pageId}/feed`;
    const response = await this.executeRequest<FacebookAPIResponse>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...payload, access_token: accessToken }),
    });
    return response.post_id || response.id;
  }

  public async uploadPhoto(
    pageId: string,
    photoUrl: string,
    accessToken: string,
    published = false
  ): Promise<string> {
    const url = `${this.baseUrl}/${pageId}/photos`;
    const response = await this.executeRequest<{ id: string }>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        url: photoUrl,
        published,
        access_token: accessToken,
      }),
    });
    return response.id;
  }

  public async createPhotoStory(
    pageId: string,
    photoId: string,
    accessToken: string
  ): Promise<string> {
    const storyUrl = `${this.baseUrl}/${pageId}/photo_stories`;
    const response = await this.executeRequest<{ id: string }>(storyUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        photo_id: photoId,
        access_token: accessToken,
      }),
    });
    return response.id;
  }

  public async initVideoStory(
    pageId: string,
    accessToken: string
  ): Promise<{ video_id: string; upload_url: string }> {
    const url = `${this.baseUrl}/${pageId}/video_stories?upload_phase=start&access_token=${accessToken}`;
    return this.executeRequest(url, { method: 'POST' });
  }

  public async finishVideoStory(
    pageId: string,
    videoId: string,
    accessToken: string
  ): Promise<string> {
    const url = `${this.baseUrl}/${pageId}/video_stories`;
    const response = await this.executeRequest<{ id: string }>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        video_id: videoId,
        upload_phase: 'finish',
        access_token: accessToken,
        published: true,
      }),
    });
    return response.id;
  }

  public async initReel(
    pageId: string,
    accessToken: string
  ): Promise<{ video_id: string; upload_url: string }> {
    const url = `${this.baseUrl}/${pageId}/video_reels?upload_phase=start&access_token=${accessToken}`;
    return this.executeRequest(url, { method: 'POST' });
  }

  public async finishReel(pageId: string, payload: any): Promise<string> {
    const url = `${this.baseUrl}/${pageId}/video_reels`;
    const response = await this.executeRequest<{ id: string }>(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return response.id;
  }

  public async uploadVideoBinary(
    uploadUrl: string,
    videoUrl: string,
    accessToken: string,
    isReel = false
  ): Promise<void> {
    const videoData = await fetch(videoUrl);
    const videoBuffer = await videoData.arrayBuffer();

    const headers: Record<string, string> = {
      Authorization: `OAuth ${accessToken}`,
    };

    if (isReel) {
      headers['file_url'] = videoUrl;
    } else {
      headers['offset'] = '0';
      headers['file_size'] = String(videoBuffer.byteLength);
      headers['Content-Type'] = 'application/octet-stream';
    }

    await fetch(uploadUrl, {
      method: 'POST',
      headers,
      body: videoBuffer,
    });
  }

  public async updatePost(cmd: {
    platformPostId: string;
    accessToken: string;
    message?: string;
    isHidden?: boolean;
    scheduledTime?: Date;
  }): Promise<void> {
    const url = `${this.baseUrl}/${cmd.platformPostId}`;
    const payload: any = {};
    if (cmd.message !== undefined) {
      payload.message = cmd.message;
    }
    if (cmd.isHidden !== undefined) {
      payload.is_hidden = cmd.isHidden;
    }
    if (cmd.scheduledTime) {
      payload.scheduled_publish_time = Math.floor(cmd.scheduledTime.getTime() / 1000);
    }

    await this.executeRequest(
      url,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...payload, access_token: cmd.accessToken }),
      },
      { action: 'updatePost' }
    );
  }

  public async deletePost(postId: string, accessToken: string): Promise<void> {
    const url = `${this.baseUrl}/${postId}?access_token=${accessToken}`;
    await this.executeRequest(url, { method: 'DELETE' }, { action: 'deletePost' });
  }

  public async executeRequest<T>(
    url: string,
    options: RequestInit,
    context: { action: string; businessId?: string } = { action: 'unknown' }
  ): Promise<T> {
    const businessId = context.businessId || 'facebook-api';
    const action = context.action;
    return this.retryPolicy.execute(
      async () => {
        return this.errorInterceptor.intercept(
          {
            platform: 'facebook',
            action,
            requestId: '',
            businessId,
            url: url.replace(/access_token=[^&]+/, 'access_token=***'),
          },
          async () => {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), this.REQUEST_TIMEOUT);

            try {
              const response = await this.httpClient(url, {
                ...options,
                signal: controller.signal,
              });
              clearTimeout(timeoutId);

              if (!response.ok) {
                const errorBody = await response.json().catch(() => ({}));
                const errorObj = errorBody.error || {
                  status: response.status,
                  statusText: response.statusText,
                  message: errorBody,
                };
                const error: any = new Error(JSON.stringify(errorObj));
                error.response = { status: response.status };
                throw error;
              }

              return (await response.json()) as T;
            } catch (error) {
              clearTimeout(timeoutId);
              throw error;
            }
          }
        );
      },
      `facebook-${action}`,
      businessId
    );
  }
}
