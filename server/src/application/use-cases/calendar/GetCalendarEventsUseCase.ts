import { Post, PostId, UserId, AccountId, PostStatus } from '../../../domain/entities/Post';
import { DomainError } from '../../../domain/errors/DomainError';
import { IAdapterFactoryPort } from '../../../domain/ports/IAdapterFactoryPort';
import { PlatformRawPost as RawPost, RawStory } from '../../../domain/ports/IPlatformAdapter';
import { IPostRepository } from '../../../domain/ports/IPostRepository';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { Platform } from '../../../domain/value-objects/Platform';
import { SocialAccount } from '../../../types';
import { determineMediaType, MediaItem } from '../../../utils/mediaUtils';
import { IAccountsUseCase } from '../accounts/AccountsUseCase';

export interface CalendarEvent {
  id: string;
  type: 'post' | 'reel' | 'story';
  title: string;
  scheduledTime?: Date;
  publishedAt?: Date;
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  platform: string[];
  mediaType?: 'image' | 'video' | 'text' | 'carousel' | 'link';
  media?: MediaItem[];
  permalink?: string;
  account?: {
    id: string;
    name: string;
    avatarUrl?: string;
  };
  isExpired?: boolean; // For stories: true if createdAt + 24h < now
  expiresAt?: Date; // For stories: createdAt + 24h
}

export interface CalendarOptions {
  startDate?: Date;
  endDate?: Date;
  accountIds?: string[];
  platform?: string; // Filter by platform: 'facebook', 'instagram', 'tiktok', 'google'
  search?: string; // Search query for post content
  includePublished?: boolean;
  includeScheduled?: boolean;
}

export interface CalendarResponse {
  events: CalendarEvent[];
  meta: {
    total: number;
    startDate: string;
    endDate: string;
  };
}

export interface IGetCalendarEventsUseCase {
  execute(userId: string, options: CalendarOptions): Promise<CalendarResponse>;
}

export class GetCalendarEventsUseCase implements IGetCalendarEventsUseCase {
  constructor(
    private readonly postRepository: IPostRepository,
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly accountsUseCase: IAccountsUseCase
  ) {}

  public async execute(userId: string, options: CalendarOptions): Promise<CalendarResponse> {
    const now = new Date();
    const startDate = options.startDate ?? new Date(now.getFullYear(), now.getMonth(), 1);
    const endDate =
      options.endDate ?? new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59);
    const allAccounts = await this.accountRepository.findByUserId(userId);
    const targetAccounts = this.filterAccounts(allAccounts, options);
    const accountMap = new Map(allAccounts.map((acc) => [acc.id, acc]));
    const [apiEvents, dbPosts] = await Promise.all([
      this.fetchFromAdapters(targetAccounts, startDate, endDate, options),
      this.fetchFromDatabase(userId, startDate, endDate, options, targetAccounts),
    ]);

    // Deduplicate apiEvents and dbPosts by id
    const uniqueApiEvents = Array.from(new Map(apiEvents.map((e) => [e.id, e])).values());
    const uniqueDbPosts = Array.from(new Map(dbPosts.map((p) => [p.id.value, p])).values());

    const dbEvents = uniqueDbPosts.map((post) =>
      this.mapPostToEvent(post, accountMap, allAccounts)
    );

    const mergedEvents = this.mergeAndProcessEvents(uniqueApiEvents, dbEvents, options);

    return {
      events: mergedEvents,
      meta: {
        total: mergedEvents.length,
        startDate: startDate.toISOString(),
        endDate: endDate.toISOString(),
      },
    };
  }

  // ==========================================
  // Core Helpers
  // ==========================================

  private filterAccounts(accounts: SocialAccount[], options: CalendarOptions): SocialAccount[] {
    return accounts.filter((acc) => {
      if (
        options.platform &&
        !acc.provider?.toLowerCase().startsWith(options.platform.toLowerCase())
      ) {
        return false;
      }
      if (options.accountIds?.length && !options.accountIds.includes(acc.id!)) {
        return false;
      }
      return true;
    });
  }

  private async fetchFromDatabase(
    userId: string,
    startDate: Date,
    endDate: Date,
    options: CalendarOptions,
    targetAccounts: SocialAccount[] // Used to filter scheduled posts by account
  ): Promise<Post[]> {
    const promises: Promise<Post[]>[] = [];
    const accountIds = targetAccounts.map((acc) => ({ value: acc.id }) as AccountId);

    // Scheduled Posts (DB)
    if (options.includeScheduled !== false) {
      promises.push(
        this.postRepository.findByDateRange(
          { value: userId } as UserId,
          startDate,
          endDate,
          accountIds
        )
      );
    }

    // Published Posts (DB - as fallback/base)
    if (options.includePublished !== false) {
      // Note: Repository might need optimization to filter by date at DB level instead of fetching all
      promises.push(
        this.postRepository
          .findByUserId({ value: userId } as UserId)
          .then((posts) =>
            posts.filter(
              (p) =>
                p.status === PostStatus.PUBLISHED &&
                p.createdAt &&
                p.createdAt >= startDate &&
                p.createdAt <= endDate
            )
          )
      );
    }

    const results = await Promise.all(promises);
    const posts = results.flat();

    // Apply filters
    return posts.filter((p) => {
      // Filter by Platform string stored in Post
      if (
        options.platform &&
        p.platform &&
        !p.platform.toLowerCase().includes(options.platform.toLowerCase())
      ) {
        return false;
      }
      // Filter by Account ID stored in Post
      if (
        options.accountIds?.length &&
        p.targetAccounts?.[0] &&
        !options.accountIds.includes(p.targetAccounts[0].value)
      ) {
        return false;
      }

      return true;
    });
  }

  private async fetchFromAdapters(
    accounts: SocialAccount[],
    startDate: Date,
    endDate: Date,
    options: CalendarOptions
  ): Promise<CalendarEvent[]> {
    if (options.includePublished === false || !this.adapterFactory || accounts.length === 0) {
      return [];
    }

    const results = await Promise.all(
      accounts.map((acc) => this.fetchAccountEventsSafe(acc, startDate, endDate))
    );
    return results.flat();
  }

  private async fetchAccountEventsSafe(
    account: SocialAccount,
    startDate: Date,
    endDate: Date
  ): Promise<CalendarEvent[]> {
    try {
      return await this.fetchAccountEvents(account, startDate, endDate);
    } catch (error) {
      // Retry logic for Token Expired
      if (this.isTokenError(error)) {
        try {
          await this.accountsUseCase.refreshToken(account.id!);
          const refreshedAccount = await this.accountRepository.findById(account.id!);
          if (refreshedAccount?.accessToken) {
            return await this.fetchAccountEvents(refreshedAccount, startDate, endDate);
          }
        } catch {
          /* Ignore retry fail */
        }
      }
      return [];
    }
  }

  private async fetchAccountEvents(
    account: SocialAccount,
    startDate: Date,
    endDate: Date
  ): Promise<CalendarEvent[]> {
    const platformName = account.provider?.split('_')[0] as any;
    if (!platformName || !account.accessToken || !account.providerId) {
      return [];
    }

    const adapter = this.adapterFactory.getAdapter(Platform.fromString(platformName));
    if (!adapter) {
      return [];
    }

    const [postsRes, storiesRes] = await Promise.all([
      adapter.getPosts(account.providerId, account.accessToken, {
        startDate,
        endDate,
        status: 'published',
        limit: 100,
      }),
      adapter.getStories
        ? adapter.getStories(account.providerId, account.accessToken)
        : Promise.resolve([]),
    ]);

    const postEvents = postsRes.posts.map((p) => this.mapRawPostToEvent(p, account, platformName));

    // Manual date filter for stories as API might not support it
    const storyEvents = storiesRes
      .filter((s) => s.publishedAt >= startDate && s.publishedAt <= endDate)
      .map((s) => this.mapRawStoryToEvent(s, account, platformName));

    return [...postEvents, ...storyEvents];
  }

  private mergeAndProcessEvents(
    apiEvents: CalendarEvent[],
    dbEvents: CalendarEvent[],
    options: CalendarOptions
  ): CalendarEvent[] {
    let allEvents = [...apiEvents];

    // Deduplication Logic: API events take precedence over DB events
    // 1. Identify API events (Social IDs usually start with numeric or specific prefixes, unlike UUIDs)
    // Note: Logic preserved from original - strict check on fb/ig IDs or timestamp proximity

    for (const dbEvent of dbEvents) {
      const isDuplicate = apiEvents.some((apiEvent) => {
        // Check matching platform & account
        if (apiEvent.type !== dbEvent.type) {
          return false;
        }
        if (apiEvent.account?.id !== dbEvent.account?.id) {
          return false;
        }

        // Check ID match (Direct mapping)
        if (apiEvent.id === dbEvent.id) {
          return true;
        }

        // Check Time proximity (within 1 min) for loose matching
        const apiTime = apiEvent.publishedAt?.getTime() || 0;
        const dbTime = dbEvent.publishedAt?.getTime() || 0;
        return Math.abs(apiTime - dbTime) < 60000;
      });

      if (!isDuplicate) {
        allEvents.push(dbEvent);
      }
    }

    // Search Filter
    if (options.search?.trim()) {
      const searchLower = options.search.toLowerCase().trim();
      allEvents = allEvents.filter(
        (e) =>
          e.title.toLowerCase().includes(searchLower) ||
          e.account?.name.toLowerCase().includes(searchLower)
      );
    }

    // Sort by Time
    return allEvents.sort((a, b) => {
      const timeA = a.scheduledTime ?? a.publishedAt ?? new Date(0);
      const timeB = b.scheduledTime ?? b.publishedAt ?? new Date(0);
      return timeA.getTime() - timeB.getTime();
    });
  }

  // ==========================================
  // Mappers & Utils
  // ==========================================

  private mapPostToEvent(
    post: Post,
    accountMap: Map<string | undefined, SocialAccount>,
    allAccounts: SocialAccount[]
  ): CalendarEvent {
    const accountsToUse =
      post.targetAccounts.length > 0
        ? (post.targetAccounts
            .map((acc) => accountMap.get(acc.value))
            .filter(Boolean) as SocialAccount[])
        : allAccounts;

    const account = accountsToUse[0];
    const platforms = post.platform
      ? [post.platform]
      : Array.from(
          new Set(accountsToUse.map((a) => a.provider?.split('_')[0] || '').filter(Boolean))
        );

    // Text & Title
    const textContent = post.content.text || '';
    const title = textContent.length > 50 ? `${textContent.substring(0, 47)}...` : textContent;

    // Media
    const media: MediaItem[] = post.media.map((m) => ({
      type: m.isVideo() ? 'video' : 'image',
      url: m.url,
      thumbnailUrl: m.thumbnail,
    }));
    const isReel = media.length === 1 && media[0].type === 'video';

    // Story Logic
    const isStory = post.originalPayload?.type === 'story';
    const expiresAt =
      isStory && post.createdAt ? new Date(post.createdAt.getTime() + 86400000) : undefined;

    return {
      id: post.id.value,
      type: isStory ? 'story' : post.originalPayload?.type === 'reel' || isReel ? 'reel' : 'post',
      title,
      scheduledTime: post.scheduledTime?.value,
      publishedAt: post.status === PostStatus.PUBLISHED ? post.createdAt : undefined,
      status: this.normalizeStatus(post.status),
      platform: platforms.length > 0 ? platforms : ['unknown'],
      mediaType: determineMediaType(media, { isReel, hasSharedLink: !!post.content.link }),
      media: media.length > 0 ? media : undefined,
      permalink: post.content.link || undefined,
      account: account
        ? { id: account.id!, name: account.name, avatarUrl: account.avatar }
        : undefined,
      isExpired: expiresAt ? new Date() > expiresAt : undefined,
      expiresAt,
    };
  }

  private mapRawPostToEvent(raw: RawPost, account: SocialAccount, platform: string): CalendarEvent {
    const content = raw.content || raw.message || raw.caption || '';
    const media = raw.media || [];
    const isReel = raw.mediaType === 'video' || (media.length === 1 && media[0]?.type === 'video');
    const isScheduled = !!raw.scheduledTime || raw.isPublished === false;

    return {
      id: raw.id,
      type: isReel ? 'reel' : 'post',
      title: content.length > 50 ? `${content.substring(0, 47)}...` : content,
      scheduledTime: raw.scheduledTime,
      publishedAt: isScheduled
        ? undefined
        : raw.createdAt || (raw.created_time ? new Date(raw.created_time) : undefined),
      status: isScheduled ? 'scheduled' : 'published',
      platform: [platform],
      mediaType: determineMediaType(media, { isReel, hasSharedLink: false }),
      media: media.length > 0 ? media : undefined,
      permalink: raw.permalink,
      account: { id: account.id!, name: account.name, avatarUrl: account.avatar },
    };
  }

  private mapRawStoryToEvent(
    raw: RawStory,
    account: SocialAccount,
    platform: string
  ): CalendarEvent {
    const publishedAt = raw.publishedAt;
    const expiresAt = new Date(publishedAt.getTime() + 86400000);
    const media: MediaItem[] = raw.mediaUrl
      ? [
          {
            type: raw.mediaType === 'video' ? 'video' : 'image',
            url: raw.mediaUrl,
            thumbnailUrl: raw.thumbnailUrl,
          },
        ]
      : [];

    return {
      id: raw.id,
      type: 'story',
      title: 'Story',
      publishedAt,
      status: raw.status === 'published' ? 'published' : 'draft',
      platform: [platform],
      mediaType: raw.mediaType === 'video' ? 'video' : 'image',
      media: media.length > 0 ? media : undefined,
      account: { id: account.id!, name: account.name, avatarUrl: account.avatar },
      isExpired: new Date() > expiresAt,
      expiresAt,
    };
  }

  private normalizeStatus(status: PostStatus): CalendarEvent['status'] {
    const map: Record<string, CalendarEvent['status']> = {
      [PostStatus.PUBLISHED]: 'published',
      [PostStatus.SCHEDULED]: 'scheduled',
      [PostStatus.PUBLISHING]: 'scheduled',
      [PostStatus.FAILED]: 'failed',
      [PostStatus.DRAFT]: 'draft',
    };
    return map[status] || 'draft';
  }

  private isTokenError(err: any): boolean {
    return (
      (err instanceof DomainError && err.code === 'TOKEN_EXPIRED') ||
      (err?.message && /token|auth/i.test(err.message)) ||
      err?.code === 'TOKEN_EXPIRED'
    );
  }
}
