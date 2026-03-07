/**
 * AudienceInsightsUseCase
 *
 * Focused UseCase for Audience/Demographic analytics
 * Handles profile data, follower growth, demographics
 */

import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import {
  GetInsightsOptions,
  InsightType,
  ProfileInsight,
  AudienceInsight,
} from '../../../domain/ports/IInsightProviderPort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { InsightsFetchService } from '../../services/InsightsFetchService';

// DTOs
export interface ProfileInsights {
  id: string;
  name: string;
  username: string;
  about: string;
  avatarUrl: string;
  followersCount: number;
  fanCount: number;
  followingCount: number;
  postCount: number;
  website?: string;
  category?: string;
}

export interface AudienceGrowth {
  followers: { date: string; count: number }[];
  growth: number;
}

export interface InstagramAudience {
  demographics: {
    gender: Record<string, number>;
    age: Record<string, number>;
    location: { city: string; count: number }[];
  };
  activeHours: Record<number, number>;
}

export class AudienceInsightsUseCase {
  constructor(
    private readonly insightsFetchService: InsightsFetchService,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  public async getProfile(userId: string, accountId: string): Promise<ProfileInsights> {
    const cacheKey = `insights:profile:${accountId}`;

    return this.insightsFetchService.getOrFetchWithCoalescing<ProfileInsights>(
      cacheKey,
      3600,
      async () => {
        return this.insightsFetchService.fetchInsights<ProfileInsights, ProfileInsight>(
          userId,
          accountId,
          'profile',
          () => ({
            id: '',
            name: '',
            username: '',
            about: '',
            avatarUrl: '',
            followersCount: 0,
            fanCount: 0,
            followingCount: 0,
            postCount: 0,
          }),
          (data: ProfileInsight) => ({
            id: data.id,
            name: data.name,
            username: data.username || '',
            about: data.about || '',
            avatarUrl: data.avatarUrl || '',
            followersCount: data.followersCount,
            fanCount: data.fanCount || 0,
            followingCount: data.followingCount,
            postCount: data.postCount,
            website: data.website,
            category: data.category,
          })
        );
      }
    );
  }

  public async getAudienceGrowth(
    userId: string,
    accountId: string,
    period: string
  ): Promise<AudienceGrowth> {
    return { followers: [], growth: 0 };
  }

  public async getAudience(userId: string, accountId: string): Promise<InstagramAudience> {
    return await this.insightsFetchService.fetchInsights<InstagramAudience, AudienceInsight>(
      userId,
      accountId,
      'audience',
      () => ({ demographics: { gender: {}, age: {}, location: [] }, activeHours: {} }),
      (data: AudienceInsight) => ({
        demographics: {
          gender: {
            male: data.genderBreakdown.male,
            female: data.genderBreakdown.female,
            other: data.genderBreakdown.other || 0,
          } as any,
          age: data.ageGroups.reduce((acc, g) => ({ ...acc, [g.range]: g.percentage }), {}),
          location: data.topCities?.map((c) => ({ city: c.name, count: c.count })) || [],
        },
        activeHours: {},
      })
    );
  }
}
