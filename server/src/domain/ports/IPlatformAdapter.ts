import { Media } from '../value-objects/Media';
import { Platform } from '../value-objects/Platform';
import { PostContent } from '../value-objects/PostContent';
import { ScheduledTime } from '../value-objects/ScheduledTime';
import { InsightType, InsightData, GetInsightsOptions } from './IInsightProviderPort';
import { PublishCommand, PublishResult, ValidationResult } from './IPublisherPort';
import { UpdatePostCommand } from './IPostManagerPort';

interface PlatformMediaItem {
  type: 'image' | 'video';
  url: string;
  thumbnailUrl?: string;
}

interface AccountInfo {
  providerId: string;
  internalId?: string;
  name: string;
  avatar?: string;
}

interface EngagementMetrics {
  totalReactions: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalViews: number;
  totalClicks?: number;
  totalEngagement?: number;
  reactionsBreakdown?: Record<string, number>;
}

interface CommentDTO {
  id: string;
  message: string;
  createdAt: Date;
  author?: {
    id: string;
    name: string;
    picture?: string;
  };
}

interface PostDetailDTO {
  id: string;
  userId: string;
  content: string;
  media?: PlatformMediaItem[];
  mediaType: string;
  permaLink?: string;
  embedLink?: string;
  sharedLink?: string;
  status: string;
  platform: string;
  socialAccountIds: string[];
  createdAt: Date;
  updatedAt?: Date;
  account: AccountInfo;
  engagement: EngagementMetrics;
  comments?: CommentDTO[];
  insights?: Record<string, unknown>;
  isHidden?: boolean;
  isReel?: boolean;
  author?: { id: string; name: string; picture?: string };
  type?: 'story' | 'reel' | 'post';
  insightsStatus?: string;
}

interface PostDetailResult {
  postData: PostDetailDTO | null;
  found: boolean;
  error?: string;
}

interface PlatformRawPost {
  readonly id: string;
  readonly content?: string;
  readonly message?: string;
  readonly caption?: string;
  readonly createdAt?: Date;
  readonly scheduledTime?: Date;
  readonly created_time?: string;
  readonly create_time?: number;
  readonly media?: PlatformMediaItem[];
  readonly mediaType?: string;
  readonly platform?: string;
  readonly permalink?: string;
  readonly isPublished?: boolean;
  [key: string]: unknown;
}

interface RawStory {
  readonly id: string;
  readonly platform: string;
  readonly mediaType: 'image' | 'video';
  readonly mediaUrl: string;
  readonly thumbnailUrl?: string;
  readonly publishedAt: Date;
  readonly status: string;
}

interface SocialAccountInfo {
  id: string;
  providerId: string;
  name: string;
  avatar?: string;
  accessToken: string;
  provider: string;
  userId?: string;
}

interface PlatformAccountProfile {
  readonly id: string;
  readonly name?: string;
  readonly username?: string;
  readonly followersCount?: number;
  readonly followingCount?: number;
  readonly mediaCount?: number;
  readonly biography?: string;
  readonly website?: string;
  readonly profilePictureUrl?: string;
  readonly category?: string;
}

interface IPostPublisher {
  publish(command: PublishCommand, requestId: string, businessId: string): Promise<PublishResult>;
}

interface IStoryPublisher {
  publishStory(
    pageIdOrUserId: string,
    mediaUrl: string,
    accessToken: string
  ): Promise<{ id: string }>;
}

interface IReelPublisher {
  publishReel(
    pageId: string,
    videoUrl: string,
    caption: string,
    accessToken: string,
    options?: { scheduledPublishTime?: number; title?: string; privacyLevel?: string }
  ): Promise<{ id: string }>;
}

interface IContentValidator {
  validateContent(content: PostContent, media: Media[]): ValidationResult;
}

interface IPostManager {
  updatePost(command: UpdatePostCommand): Promise<void>;
  deletePost(postId: string, accessToken: string): Promise<void>;
}

interface IInsightProvider {
  getInsights(type: InsightType, options: GetInsightsOptions): Promise<InsightData | null>;
  getSupportedInsightTypes(): InsightType[];
}

interface IPlatformProfileProvider {
  getAccountInfo(providerId: string, accessToken: string): Promise<PlatformAccountProfile>;
}

interface PlatformCapabilities {
  hasStories: boolean;
  hasReels: boolean;
  hasInsights: boolean;
  hasScheduling: boolean;
  hasCarousel: boolean;
}

interface IPlatformAdapter extends IPostPublisher, IContentValidator, IInsightProvider {
  readonly platform: Platform;
  getCapabilities(): PlatformCapabilities;
  readonly updatePost?: IPostManager['updatePost'];
  readonly deletePost?: IPostManager['deletePost'];
  readonly publishStory?: IStoryPublisher['publishStory'];
  readonly publishReel?: IReelPublisher['publishReel'];
  readonly getAccountInfo?: IPlatformProfileProvider['getAccountInfo'];
  readonly getStories?: (providerId: string, accessToken: string) => Promise<RawStory[]>;
  readonly refreshToken?: (refreshToken: string, providerId: string) => Promise<string>;
  readonly validateToken?: (accessToken: string, providerId: string) => Promise<boolean>;
  readonly postComment?: (
    postId: string,
    message: string,
    accessToken: string
  ) => Promise<{ id: string }>;
  canHandle(postId: string): boolean;
  getPostDetails(
    postId: string,
    accessToken: string,
    userId: string,
    account: unknown
  ): Promise<PostDetailResult>;
  getPosts(
    providerId: string,
    accessToken: string,
    options?: {
      startDate?: Date;
      endDate?: Date;
      status?: 'published' | 'scheduled';
      limit?: number;
      cursor?: string;
      includeStats?: boolean;
    }
  ): Promise<{ posts: PlatformRawPost[]; nextCursor?: string }>;
}

export {
  AccountInfo,
  CommentDTO,
  EngagementMetrics,
  GetInsightsOptions,
  IContentValidator,
  IInsightProvider,
  IPlatformAdapter,
  IPlatformProfileProvider,
  IPostManager,
  IPostPublisher,
  IReelPublisher,
  InsightData,
  InsightType,
  IStoryPublisher,
  PlatformAccountProfile,
  PlatformCapabilities,
  PlatformMediaItem,
  PlatformMediaItem as MediaItem,
  PlatformRawPost,
  PlatformRawPost as RawPost,
  PostDetailDTO,
  PostDetailResult,
  PublishCommand,
  PublishResult,
  RawStory,
  SocialAccountInfo,
  UpdatePostCommand,
  ValidationResult,
}
