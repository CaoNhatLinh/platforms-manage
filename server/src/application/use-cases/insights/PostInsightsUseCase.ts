/**
 * PostInsightsUseCase
 *
 * Focused UseCase for individual Post analytics
 * Handles post-level metrics, video analytics, distribution
 */

import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import {
  GetInsightsOptions,
  InsightType,
  PostInsight,
} from '../../../domain/ports/IInsightProviderPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { InsightsFetchService } from '../../services/InsightsFetchService';

// DTOs
export interface PostInsights {
  postId: string;
  reach: number;
  impressions: number;
  likes: number;
  comments: number;
  shares: number;
  engagement: number;
}

export interface VideoAnalytics {
  totalViews: number;
  avgWatchTime: number;
  completionRate: number;
}

export interface PostDistribution {
  byType: Record<string, number>;
  byDay: Record<string, number>;
}

export class PostInsightsUseCase {
  constructor(
    private readonly insightsFetchService: InsightsFetchService,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  public async getPost(userId: string, postId: string): Promise<PostInsights> {
    const cacheKey = `insights:post:${postId}`;

    return this.insightsFetchService.getOrFetchWithCoalescing<PostInsights>(
      cacheKey,
      1800,
      async () => {
        return this.insightsFetchService.fetchInsights<PostInsights, PostInsight>(
          userId,
          postId,
          'post_insights',
          () => this.emptyPostInsights(postId),
          (data: PostInsight) => ({
            postId: data.postId,
            reach: data.reach || 0,
            impressions: data.impressions || 0,
            likes: data.reactions || 0,
            comments: data.comments || 0,
            shares: data.shares || 0,
            engagement: data.engagement || 0,
          })
        );
      }
    );
  }

  public async getVideoAnalytics(userId: string, accountId: string): Promise<VideoAnalytics> {
    return { totalViews: 0, avgWatchTime: 0, completionRate: 0 };
  }

  public async getPostDistribution(userId: string, accountId: string): Promise<PostDistribution> {
    return { byType: {}, byDay: {} };
  }

  // ============ PRIVATE HELPERS ============

  private emptyPostInsights(postId: string): PostInsights {
    return { postId, reach: 0, impressions: 0, likes: 0, comments: 0, shares: 0, engagement: 0 };
  }
}
