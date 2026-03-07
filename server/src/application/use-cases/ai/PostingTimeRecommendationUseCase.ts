import { Post } from '@domain/entities/Post';
import { ILogger } from '@domain/ports/ILogger';
import { IPostRepository } from '@domain/ports/IPostRepository';
import { ISocialAccountRepository } from '@domain/ports/ISocialAccountRepository';
import { IGeminiAdapter } from '@infrastructure/adapters/ai';

import { SUPPORTED_PLATFORMS, isValidPlatform } from './AIUseCaseTypes';
import { ValidationError, ErrorCode, ErrorSeverity, DomainError } from '../../../domain/errors';

interface HourlyEngagementStats {
  hour: number;
  dayOfWeek: number;
  totalPosts: number;
  totalLikes: number;
  totalComments: number;
  totalShares: number;
  totalViews: number;
  avgEngagementRate: number;
}

interface EngagementDataForAI {
  totalPosts: number;
  hourlyStats: HourlyEngagementStats[];
  topPerformingHours: {
    hour: number;
    dayOfWeek: number;
    avgEngagement: number;
  }[];
  platform: string;
}

export interface IPostingTimeRecommendationUseCase {
  getRecommendedTimes(
    userId: string,
    platform: string,
    daysRange?: number
  ): Promise<
    { datetime: string; label: string; score?: number; source?: string; reasoning?: string }[]
  >;
}

export class PostingTimeRecommendationUseCase implements IPostingTimeRecommendationUseCase {
  constructor(
    private readonly geminiAdapter: IGeminiAdapter,
    private readonly accountRepo: ISocialAccountRepository,
    private readonly postRepo: IPostRepository,
    private readonly logger: ILogger
  ) {}

  /**
   * Get recommended posting times - AI-powered with engagement data analysis
   *
   * Algorithm priority:
   * 1. User's historical engagement data (if available) - highest accuracy
   * 2. AI Gemini analysis combining user data + platform best practices
   * 3. Platform best practices fallback (if no user data)
   *
   * Returns exactly 2 time slots per day requested
   */
  public async getRecommendedTimes(
    userId: string,
    platform: string,
    daysRange = 1,
    requestId?: string
  ): Promise<
    { datetime: string; label: string; score?: number; source?: string; reasoning?: string }[]
  > {
    if (!isValidPlatform(platform)) {
      throw new ValidationError(
        {
          requestId: requestId || `req_${Date.now()}`,
          businessId: userId,
          platform: 'system',
          action: 'get_recommended_times',
          metadata: { providedPlatform: platform, supportedPlatforms: SUPPORTED_PLATFORMS },
        },
        `Platform must be one of: ${SUPPORTED_PLATFORMS.join(', ')}`
      );
    }

    let days = daysRange;
    if (days < 1) {
      days = 1;
    }
    if (days > 14) {
      days = 14;
    }

    this.logger.info('Getting recommended times with engagement analysis', {
      userId,
      platform,
      metadata: { daysRange: days },
    });

    let engagementData: EngagementDataForAI | undefined;

    try {
      let allPosts: Post[] = [];
      let cursor: Date | undefined;

      do {
        const posts = await this.postRepo.findByUserId({ value: userId } as any);
        const filteredPosts = posts.filter(
          (p) =>
            p.status === 'published' &&
            p.platform?.toLowerCase().includes(platform.toLowerCase()) &&
            (!cursor || (p.createdAt && p.createdAt < cursor))
        );

        allPosts = allPosts.concat(filteredPosts);
        cursor =
          filteredPosts.length > 0 ? filteredPosts[filteredPosts.length - 1].createdAt : undefined;
      } while (cursor && allPosts.length < 100); // Limit to 100 posts for analysis

      if (allPosts.length >= 5) {
        engagementData = this.calculateEngagementStats(allPosts, platform);
      } else {
        this.logger.info('Insufficient posts for engagement analysis, using platform defaults', {
          userId,
          platform,
          metadata: { postCount: allPosts.length },
        });
      }
    } catch (error) {
      this.logger.warn('Failed to fetch engagement data, using fallback', {
        userId,
        platform,
        metadata: { error: error instanceof Error ? error.message : 'Unknown' },
      });
    }

    const recommendations = await this.geminiAdapter.getRecommendedTimes(
      platform,
      days,
      'Asia/Ho_Chi_Minh',
      engagementData
    );

    return recommendations.map((rec) => ({
      datetime: rec.time,
      label: rec.label,
      score: rec.score,
      source: rec.source,
      reasoning: rec.reasoning,
    }));
  }

  /**
   * Calculate engagement statistics from published posts
   * Analyzes posting times and their corresponding engagement rates
   */
  private calculateEngagementStats(posts: any[], platform: string): EngagementDataForAI {
    const hourlyMap = new Map<
      string,
      {
        hour: number;
        dayOfWeek: number;
        posts: number;
        totalLikes: number;
        totalComments: number;
        totalShares: number;
        totalViews: number;
      }
    >();

    for (const post of posts) {
      const publishTime = post.updatedAt || post.createdAt;
      if (!publishTime) {
        continue;
      }

      const date = new Date(publishTime);
      const hour = date.getHours();
      const dayOfWeek = date.getDay();
      const key = `${dayOfWeek}-${hour}`;
      const engagement = post.engagement || {};
      const likes = engagement.totalLikes || engagement.likes || 0;
      const comments = engagement.totalComments || engagement.comments || 0;
      const shares = engagement.totalShares || engagement.shares || 0;
      const views = engagement.totalViews || engagement.views || 1; // Avoid division by zero

      const existing = hourlyMap.get(key) || {
        hour,
        dayOfWeek,
        posts: 0,
        totalLikes: 0,
        totalComments: 0,
        totalShares: 0,
        totalViews: 0,
      };

      existing.posts++;
      existing.totalLikes += likes;
      existing.totalComments += comments;
      existing.totalShares += shares;
      existing.totalViews += views;

      hourlyMap.set(key, existing);
    }

    const hourlyStats: HourlyEngagementStats[] = Array.from(hourlyMap.values()).map((data) => ({
      hour: data.hour,
      dayOfWeek: data.dayOfWeek,
      totalPosts: data.posts,
      totalLikes: data.totalLikes,
      totalComments: data.totalComments,
      totalShares: data.totalShares,
      totalViews: data.totalViews,
      avgEngagementRate:
        data.totalViews > 0
          ? (data.totalLikes + data.totalComments + data.totalShares) / data.totalViews
          : 0,
    }));

    const topPerformingHours = hourlyStats
      .filter((s) => s.totalPosts >= 1)
      .sort((a, b) => b.avgEngagementRate - a.avgEngagementRate)
      .slice(0, 10)
      .map((s) => ({
        hour: s.hour,
        dayOfWeek: s.dayOfWeek,
        avgEngagement: s.avgEngagementRate,
      }));

    return {
      totalPosts: posts.length,
      hourlyStats,
      topPerformingHours,
      platform,
    };
  }
}
