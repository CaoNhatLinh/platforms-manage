/**
 * Aggregator Orchestrator
 * Handles cross-platform post aggregation
 */

import { facebookService } from '../platforms/meta/facebook';
import { instagramPostsService } from '../platforms/meta/instagram';
import { googleService } from '../platforms/google/google.service';
import { postsRepository } from '../../repositories/posts.repository';
import { buildMediaFromUrls, buildMediaFromFacebookPost, buildMediaFromGooglePost, determineMediaType } from '../../utils/mediaUtils';

export interface AggregatedPostsOptions {
  userId: string;
  accountIds?: string[];
  page?: number;
  limit?: number;
  startDate?: Date;
  endDate?: Date;
  platforms?: ('facebook' | 'instagram' | 'google')[];
  status?: ('published' | 'scheduled' | 'draft' | 'failed')[];
}

export interface RawPost {
  id: string;
  userId: string;
  content: string;
  media?: { type: 'image' | 'video'; url: string; thumbnailUrl?: string }[];
  permalink?: string; // Link đến bài viết trên platform
  sharedLink?: string; // Link mà user share trong post
  scheduledTime?: Date;
  status: string;
  platform: 'facebook' | 'instagram' | 'google';
  socialAccountIds: string[];
  createdAt: Date;
  updatedAt: Date;
  accountName: string;
  accountId: string;
  account?: {
    id: string;
    name: string;
    avatarUrl?: string;
    providerId?: string;
  };
  shares_count?: number;
  like_count?: number;
  comments_count?: number;
  reactions_count?: number;
  isHidden?: boolean;
  isReel?: boolean;
}

export class PostsAggregatorService {
  async getAggregatedPosts(
    accounts: any[],
    options: AggregatedPostsOptions
  ): Promise<RawPost[]> {
    const { userId, accountIds, startDate, endDate, platforms, status } = options;

    let filteredAccounts = accounts;

    if (accountIds && accountIds.length > 0) {
      filteredAccounts = filteredAccounts.filter(acc => accountIds.includes(acc.id));
    }

    if (platforms && platforms.length > 0) {
      filteredAccounts = filteredAccounts.filter(acc => {
        if (platforms.includes('facebook') && acc.provider === 'facebook_page') return true;
        if (platforms.includes('instagram') && acc.provider === 'instagram_business') return true;
        if (platforms.includes('google') && acc.provider === 'google_business') return true;
        return false;
      });
    }

    const postsPromises = filteredAccounts.map(account =>
      this.fetchAccountPosts(account)
    );

    const postsResults = await Promise.all(postsPromises);
    let allPosts = postsResults.flat();

    const shouldFetchScheduled = !status || status.includes('scheduled') || status.includes('failed');

    if (shouldFetchScheduled) {
      try {
        const scheduledPosts = await postsRepository.getScheduledPosts(userId);

        const relevantScheduledPosts = scheduledPosts.filter(post => {
          if (accountIds && accountIds.length > 0) {
            const hasMatchingAccount = post.socialAccountIds.some((id: string) => accountIds.includes(id));
            if (!hasMatchingAccount) return false;
          }

          if (platforms && platforms.length > 0) {
            if (!platforms.includes(post.platform)) return false;
          }

          if (status && status.length > 0) {
            if (!status.includes(post.status.toLowerCase() as any)) return false;
          }

          return true;
        });

        const mappedScheduledPosts: RawPost[] = relevantScheduledPosts.map(p => {
          const accountId = p.socialAccountIds[0];
          const account = accounts.find(a => a.id === accountId);
          // Sử dụng helper function thay vì duplicate code
          const media = buildMediaFromUrls(p.mediaUrls, p.thumbnailUrl);

          return {
            id: p.id,
            userId: p.userId,
            content: p.content,
            media: media.length > 0 ? media : undefined,
            sharedLink: p.link,
            scheduledTime: p.scheduledTime,
            status: p.status,
            platform: p.platform,
            socialAccountIds: p.socialAccountIds,
            createdAt: p.createdAt,
            updatedAt: p.updatedAt,
            accountName: account?.name || 'Unknown Account',
            accountId: accountId,
            account: account ? {
              id: account.id,
              name: account.name,
              avatarUrl: account.avatar || (account.providerId ? `https://graph.facebook.com/${account.providerId}/picture?type=square` : undefined),
              providerId: account.providerId
            } : undefined,
            shares_count: 0,
            like_count: 0,
            comments_count: 0,
            reactions_count: 0,
            isHidden: false,
            isReel: p.isReel
          };
        });

        allPosts = [...allPosts, ...mappedScheduledPosts];

      } catch (error) {
        console.error('Error fetching scheduled posts:', error);
      }
    }

    if (startDate || endDate) {
      allPosts = this.filterByDateRange(allPosts, startDate, endDate);
    }

    if (status && status.length > 0) {
      allPosts = allPosts.filter(post =>
        status.includes(post.status.toLowerCase() as any)
      );
    }

    allPosts.sort((a, b) => {
      const dateA = new Date(a.scheduledTime || a.createdAt || 0).getTime();
      const dateB = new Date(b.scheduledTime || b.createdAt || 0).getTime();
      return dateB - dateA;
    });

    return allPosts;
  }

  private async fetchAccountPosts(account: any): Promise<RawPost[]> {
    try {
      if (account.provider === 'facebook_page') {
        return await this.fetchFacebookPosts(account);
      } else if (account.provider === 'instagram_business') {
        return await instagramPostsService.fetchInstagramPosts(account);
      } else if (account.provider === 'google_business') {
        return await this.fetchGooglePosts(account);
      }
      return [];
    } catch (error) {
      console.error(`[PostsAggregator] Error fetching posts from ${account.name}:`, error);
      return [];
    }
  }

  private async fetchFacebookPosts(account: any): Promise<RawPost[]> {
    const fbPosts = await facebookService.getPosts(account.providerId, account.accessToken);
    if (!fbPosts || fbPosts.length === 0) return [];

    return fbPosts.map((p: any) => {
      // Sử dụng helper function - trả về { media, sharedLink }
      const { media, sharedLink } = buildMediaFromFacebookPost(p);
      const isVideo = media.some(m => m.type === 'video');
      
      // Pre-compute mediaType using centralized helper
      const mediaType = determineMediaType(media, { hasSharedLink: !!sharedLink, isReel: isVideo });

      return {
        id: `fb_${p.id}`,
        userId: account.userId,
        content: p.message || p.story || '',
        media: media.length > 0 ? media : undefined,
        mediaType,
        permalink: p.permalink_url,
        sharedLink, // Link mà user share (nếu có)
        scheduledTime: p.scheduled_publish_time ? new Date(p.scheduled_publish_time * 1000) : undefined,
        status: p.is_published ? 'PUBLISHED' : 'SCHEDULED',
        platform: 'facebook' as const,
        socialAccountIds: [account.id],
        createdAt: new Date(p.created_time),
        updatedAt: p.updated_time ? new Date(p.updated_time) : new Date(p.created_time),
        accountName: account.name,
        accountId: account.id,
        account: {
          id: account.id,
          name: account.name,
          avatarUrl: account.avatar || `https://graph.facebook.com/${account.providerId}/picture?type=square`,
          providerId: account.providerId
        },
        shares_count: p.shares?.count || 0,
        like_count: p.likes?.summary?.total_count || p.reactions?.summary?.total_count || 0,
        comments_count: p.comments?.summary?.total_count || 0,
        reactions_count: p.reactions?.summary?.total_count || 0,
        isHidden: p.is_hidden || false,
        isReel: isVideo
      };
    });
  }

  private async fetchGooglePosts(account: any): Promise<RawPost[]> {
    const googlePosts = await googleService.getPosts(account.providerId, account.accessToken);
    if (!googlePosts || googlePosts.length === 0) return [];

    return googlePosts.map((p: any) => {
      // Sử dụng helper function thay vì duplicate code
      const media = buildMediaFromGooglePost(p.media);

      return {
        id: `google_${p.name}`,
        userId: account.userId,
        content: p.summary || '',
        media: media.length > 0 ? media : undefined,
        sharedLink: p.callToAction?.url,
        status: 'PUBLISHED',
        platform: 'google' as const,
        socialAccountIds: [account.id],
        createdAt: new Date(p.createTime),
        updatedAt: new Date(p.updateTime),
        accountName: account.name,
        accountId: account.id,
        account: {
          id: account.id,
          name: account.name,
          avatarUrl: account.avatar,
          providerId: account.providerId
        },
        like_count: 0,
        comments_count: 0,
        reactions_count: 0,
        isReel: false
      };
    });
  }

  private filterByDateRange(posts: RawPost[], startDate?: Date, endDate?: Date): RawPost[] {
    return posts.filter(post => {
      const postDate = new Date(post.scheduledTime || post.createdAt);
      if (startDate && postDate < startDate) return false;
      if (endDate && postDate > endDate) return false;
      return true;
    });
  }

  async getPostsByDate(accounts: any[], targetDate: Date, userId: string): Promise<RawPost[]> {
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);

    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    return this.getAggregatedPosts(accounts, {
      userId,
      startDate: startOfDay,
      endDate: endOfDay
    });
  }

  async getScheduledPosts(accounts: any[], userId: string): Promise<RawPost[]> {
    return this.getAggregatedPosts(accounts, {
      userId,
      status: ['scheduled']
    });
  }
}

export const postsAggregatorService = new PostsAggregatorService();