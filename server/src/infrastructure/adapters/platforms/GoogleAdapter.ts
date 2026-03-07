import {
  DomainError,
  ErrorCode,
  ErrorSeverity,
  TokenError,
  PublishingError,
} from '@domain/errors/DomainError';
import { InsightType, GetInsightsOptions, InsightData } from '@domain/ports/IInsightProviderPort';
import { ILogger } from '@domain/ports/ILogger'; // Keep ILogger for constructor compatibility
import {
  IPlatformAdapter,
  PostDetailResult,
  PostDetailDTO,
  PlatformRawPost,
  PublishCommand,
  PublishResult,
  ValidationResult,
  UpdatePostCommand,
  SocialAccountInfo,
  AccountInfo,
  EngagementMetrics,
} from '@domain/ports/IPlatformAdapter';
import { Media } from '@domain/value-objects/Media';
import { Platform } from '@domain/value-objects/Platform';
import { PostContent } from '@domain/value-objects/PostContent';

import { GoogleClient } from './google/GoogleClient';
import { GOOGLE_CONSTANTS } from './google/GoogleConstants';
import { GoogleHelpers } from './google/GoogleHelpers';
import { GooglePublisher } from './google/GooglePublisher';

export class GoogleAdapter implements IPlatformAdapter {
  public readonly platform = Platform.google();
  private readonly client: GoogleClient;
  private readonly publisher: GooglePublisher;

  constructor(
    private readonly httpClient: (url: string, options: RequestInit) => Promise<Response>,
    private readonly logger: ILogger,
    private readonly baseUrl: string = GOOGLE_CONSTANTS.API_URL
  ) {
    this.client = new GoogleClient(httpClient, logger, baseUrl);
    this.publisher = new GooglePublisher(this.client);
  }

  public getCapabilities() {
    return {
      hasStories: false,
      hasReels: false,
      hasInsights: true,
      hasScheduling: false,
      hasCarousel: false,
    };
  }

  public async publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult> {
    try {
      return await this.publisher.publish(command, requestId, businessId);
    } catch (error) {
      if (
        error instanceof Error &&
        error.message.includes('Google Business does not support scheduled posts')
      ) {
        throw new DomainError({
          code: ErrorCode.SCHEDULING_FAILED,
          severity: ErrorSeverity.MEDIUM,
          safeMessage: error.message,
          isRecoverable: false,
          context: {
            requestId: '',
            businessId: command.targetId,
            platform: 'google',
            action: 'publish',
          },
        });
      }
      if (
        error instanceof Error &&
        (error.message.includes('Invalid content') ||
          error.message.includes('exceeds Google limit'))
      ) {
        throw new PublishingError(
          { platform: 'google', action: 'publish', requestId: '', businessId: '' },
          error.message
        );
      }
      throw this.normalizeError(error, 'publish');
    }
  }

  public validateContent(content: PostContent, media: Media[]): ValidationResult {
    const result = GoogleHelpers.validateContent(content, media);
    return {
      isValid: result.isValid,
      canSkip: false,
      reason: result.reason,
    };
  }

  public canHandle(postId: string): boolean {
    return postId.startsWith(GOOGLE_CONSTANTS.PREFIX) || postId.includes('localPosts');
  }

  public async getPostDetails(
    postId: string,
    accessToken: string,
    userId: string,
    account: unknown
  ): Promise<PostDetailResult> {
    const resourceName = postId.replace(GOOGLE_CONSTANTS.PREFIX, '');

    try {
      const rawData = await this.client.getPost(resourceName, accessToken);

      if (!rawData) {
        return { postData: null, found: false };
      }

      const postData = GoogleHelpers.mapToDTO(rawData, userId, account as SocialAccountInfo);
      return { postData, found: true };
    } catch (error) {
      return {
        postData: null,
        found: false,
        error: this.normalizeError(error, 'getPostDetails').message,
      };
    }
  }

  public async getPosts(
    providerId: string,
    accessToken: string
  ): Promise<{ posts: PlatformRawPost[]; nextCursor?: string }> {
    try {
      const locations = await this.client.getLocations(providerId, accessToken);
      const allPosts: PlatformRawPost[] = [];

      for (const loc of locations) {
        const posts = await this.client.getPostsForLocation(loc.name, accessToken);
        const mapped = posts.map((p) => GoogleHelpers.mapRawPost(p));
        allPosts.push(...mapped);
      }
      return { posts: allPosts, nextCursor: undefined };
    } catch (error) {
      throw this.normalizeError(error, 'getPosts');
    }
  }

  public async updatePost(command: UpdatePostCommand): Promise<void> {
    try {
      const payload: any = {};
      if (command.message !== undefined) {
        payload.summary = command.message;
      }

      const updateMask = [];
      if (payload.summary) {
        updateMask.push('summary');
      }

      if (updateMask.length === 0) {
        return;
      }

      return await this.client.updatePost(
        command.platformPostId,
        payload,
        updateMask,
        command.accessToken
      );
    } catch (error) {
      throw this.normalizeError(error, 'updatePost');
    }
  }

  public async deletePost(platformPostId: string, accessToken: string): Promise<void> {
    try {
      return await this.client.deletePost(platformPostId, accessToken);
    } catch (error) {
      throw this.normalizeError(error, 'deletePost');
    }
  }

  public async getInsights(
    _type: InsightType,
    _options: GetInsightsOptions
  ): Promise<InsightData | null> {
    return null; // Not implemented for Google yet
  }

  public getSupportedInsightTypes(): InsightType[] {
    return ['overview'];
  }

  private normalizeError(error: unknown, action: string): DomainError {
    const msg = error instanceof Error ? error.message.toLowerCase() : String(error);
    const context = { platform: 'google', action, requestId: '', businessId: '' };

    if (error instanceof DomainError) {
      return error;
    }

    if (msg.includes('token') || msg.includes('authorization')) {
      return new TokenError(context, true);
    }
    return new PublishingError(context, msg);
  }
}
