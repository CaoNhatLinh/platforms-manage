/**
 * AccountsUseCase
 *
 * Application Layer - Use Case cho việc quản lý Social Accounts
 * Tuân thủ Clean Architecture: phụ thuộc vào Domain ports
 */

import { ValidationError, DomainErrorContext } from '../../../domain/errors/DomainError';
import { enrichAccountsWithStableAvatars, enrichAccountsWithFreshAvatars, getStableAvatarUrl } from '../../../helpers/avatar.helper';
import { IAuthProviderPort } from '../../../domain/ports/IAuthProviderPort';
import { ICachePort } from '../../../domain/ports/ICachePort';
import { ILogger } from '../../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../../domain/ports/ISocialAccountRepository';
import { PlatformCapabilitiesFactory } from '../../../infrastructure/adapters/platforms/PlatformCapabilities';
import { SocialAccount } from '../../../types';
import { PlatformProvider } from '../../../types/platform.types';
export interface AccountsResult {
  data: SocialAccount[];
  meta?: { total: number; page: number; limit: number; totalPages: number };
}

export interface ConnectResult {
  accounts: SocialAccount[];
  newCount: number;
  updatedCount?: number;
}

export interface HealthResult {
  accountId: string;
  status: 'healthy' | 'warning' | 'error';
  message: string;
}

export interface IAccountsUseCase {
  getAccounts(userId: string, options?: { page?: number; limit?: number }): Promise<AccountsResult>;
  connectAccount(userId: string, code: string, platform: string): Promise<ConnectResult>;
  disconnectAccount(userId: string, accountId: string): Promise<void>;
  refreshToken(accountId: string): Promise<void>;
  refreshAvatars(userId: string): Promise<{ updated: number; accounts: SocialAccount[] }>;
  checkHealth(userId: string, accountId?: string): Promise<HealthResult[]>;
}

const TOKEN_EXPIRY_DAYS = 60;
const createErrorContext = (action: string, platform = 'unknown'): DomainErrorContext => ({
  requestId: `req-${Date.now()}`,
  businessId: 'system',
  platform,
  action,
});

export class AccountsUseCase implements IAccountsUseCase {
  constructor(
    private readonly repository: ISocialAccountRepository,
    private readonly authProviders: Map<PlatformProvider, IAuthProviderPort>,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  /**
   * Lấy danh sách accounts của user
   */
  public async getAccounts(
    userId: string,
    options?: { page?: number; limit?: number }
  ): Promise<AccountsResult> {
    const page = options?.page ?? 1;
    const limit = options?.limit ?? 20;
    const offset = (page - 1) * limit;
    const cacheKey = `accounts:${userId}:${page}:${limit}`;
    const cached = await this.cache.get<AccountsResult>(cacheKey);
    if (cached) {
      return cached;
    }
    const [accounts, total] = await Promise.all([
      this.repository.findByUserId(userId, { limit, offset }),
      this.repository.countByUserId(userId),
    ]);

    // Async enrichment: fetch fresh IG/TikTok avatars from platform APIs
    // and persist them to DB so subsequent reads are also fresh.
    // Falls back to synchronous stable URLs on failure.
    let enrichedAccounts: SocialAccount[];
    try {
      enrichedAccounts = await enrichAccountsWithFreshAvatars(accounts, this.repository);
    } catch {
      enrichedAccounts = enrichAccountsWithStableAvatars(accounts);
    }

    const result: AccountsResult = {
      data: enrichedAccounts,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
    await this.cache.set(cacheKey, result, 300); // 5 phút

    return result;
  }

  /**
   * Kết nối account mới qua OAuth
   */
  public async connectAccount(
    userId: string,
    code: string,
    platform: string
  ): Promise<ConnectResult> {
    this.logger.info('Connecting account', { userId, platform });

    const provider = platform as PlatformProvider;
    const auth = this.getAuthProvider(provider);
    const tokens = await auth.exchangeCodeForToken(code);
    let result: ConnectResult;

    if (platform.includes('facebook') || platform.includes('instagram')) {
      result = await this.processFacebookAccounts(userId, tokens.accessToken);
    } else if (platform.includes('google')) {
      result = await this.processGoogleAccounts(
        userId,
        tokens.accessToken,
        tokens.refreshToken || ''
      );
    } else if (platform.includes('tiktok')) {
      result = await this.processTikTokAccount(userId, tokens);
    } else {
      throw new ValidationError(
        createErrorContext('connectAccount', platform),
        `Unsupported platform: ${platform}`
      );
    }
    this.invalidateUserCache(userId);

    return result;
  }

  /**
   * Ngắt kết nối account
   */
  public async disconnectAccount(userId: string, accountId: string): Promise<void> {
    const account = await this.repository.findById(accountId);

    if (!account || account.userId !== userId) {
      throw new ValidationError(
        createErrorContext('disconnectAccount'),
        'Account not found or access denied'
      );
    }

    await this.repository.delete(accountId);
    this.invalidateUserCache(userId);

    this.logger.info('Account disconnected', { userId, accountId });
  }

  /**
   * Refresh token cho account
   */
  public async refreshToken(accountId: string): Promise<void> {
    const account = await this.repository.findById(accountId);

    if (!account?.refreshToken) {
      throw new ValidationError(
        createErrorContext('refreshToken'),
        'Invalid account or no refresh token'
      );
    }

    const auth = this.getAuthProvider(account.provider as PlatformProvider);
    const newTokens = await auth.refreshToken(account.refreshToken);

    const updateData: Partial<SocialAccount> = {
      accessToken: newTokens.accessToken,
      refreshToken: newTokens.refreshToken,
      expiresAt: newTokens.expiresAt,
    };
    if (PlatformCapabilitiesFactory.requiresSpecialTokenRefresh(account.provider)) {
      try {
        const userInfo = await auth.getUserInfo(newTokens.accessToken);
        if (userInfo.avatarUrl) {
          updateData.avatar = userInfo.avatarUrl;
        }
      } catch (error) {
        this.logger.warn('Failed to refresh TikTok profile info', {
          accountId,
          metadata: { error },
        });
      }
    }

    await this.repository.update(accountId, updateData);

    this.invalidateUserCache(account.userId);
  }

  /**
   * Force-refresh avatars for all of a user's accounts.
   * Calls platform APIs (Instagram Graph, TikTok User Info) to get fresh CDN URLs,
   * persists them to the DB, and invalidates cache.
   */
  public async refreshAvatars(
    userId: string,
  ): Promise<{ updated: number; accounts: SocialAccount[] }> {
    const accounts = await this.repository.findByUserId(userId);

    // enrichAccountsWithFreshAvatars handles API calls + DB writes
    const refreshed = await enrichAccountsWithFreshAvatars(accounts, this.repository);

    // Count how many actually changed
    const updated = refreshed.filter(
      (r, i) => r.avatar !== accounts[i].avatar,
    ).length;

    this.invalidateUserCache(userId);
    this.logger.info(
      `Avatars refreshed: ${updated}/${accounts.length} updated`,
      { userId }
    );

    return { updated, accounts: refreshed };
  }

  /**
   * Kiểm tra health status của accounts
   */
  public async checkHealth(userId: string, accountId?: string): Promise<HealthResult[]> {
    const accounts = accountId
      ? ([await this.repository.findById(accountId)].filter(Boolean) as SocialAccount[])
      : await this.repository.findByUserId(userId);

    const results: HealthResult[] = [];

    for (const account of accounts) {
      const health = await this.checkAccountHealth(account);
      results.push(health);
    }

    return results;
  }

  // === Private Methods ===

  private getAuthProvider(provider: PlatformProvider): IAuthProviderPort {
    const auth = this.authProviders.get(provider);
    if (!auth) {
      throw new ValidationError(
        createErrorContext('getAuthProvider', provider),
        `Auth provider not configured for ${provider}`
      );
    }
    return auth;
  }

  private async processFacebookAccounts(
    userId: string,
    userAccessToken: string
  ): Promise<ConnectResult> {
    const auth = this.getAuthProvider('facebook_page');
    const pages = await auth.getPages(userAccessToken);

    let newCount = 0;
    let updatedCount = 0;
    const accounts: SocialAccount[] = [];

    for (const page of pages) {
      const longLivedToken = await auth.exchangeLongLivedToken(page.accessToken);
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + TOKEN_EXPIRY_DAYS);

      const result = await this.upsertAccount({
        userId,
        provider: 'facebook_page',
        providerId: page.id,
        name: page.name,
        accessToken: longLivedToken,
        avatar: getStableAvatarUrl('facebook_page', page.id),
        expiresAt,
      });

      if (result.isNew) {
        newCount++;
      } else {
        updatedCount++;
      }
      accounts.push(result.data);
      if (page.instagramBusinessAccount) {
        const igResult = await this.upsertAccount({
          userId,
          provider: 'instagram_business',
          providerId: page.instagramBusinessAccount.id,
          name: page.instagramBusinessAccount.username,
          accessToken: longLivedToken,
          avatar: page.instagramBusinessAccount.avatar, // Instagram CDN — no stable URL available
          expiresAt,
        });

        if (igResult.isNew) {
          newCount++;
        } else {
          updatedCount++;
        }
        accounts.push(igResult.data);
      }
    }

    return { accounts, newCount, updatedCount };
  }

  private async processGoogleAccounts(
    userId: string,
    accessToken: string,
    refreshToken: string
  ): Promise<ConnectResult> {
    const auth = this.getAuthProvider('google_business');
    const businessAccounts = await auth.getBusinessAccounts(accessToken);

    let newCount = 0;
    let updatedCount = 0;
    const accounts: SocialAccount[] = [];

    for (const business of businessAccounts) {
      const locations = await auth.getLocations(accessToken, business.name);

      for (const location of locations) {
        const expiresAt = new Date();
        expiresAt.setHours(expiresAt.getHours() + 1);

        const result = await this.upsertAccount({
          userId,
          provider: 'google_business',
          providerId: `${business.name}/${location.name}`,
          name: location.title,
          accessToken,
          refreshToken,
          avatar: location.profilePhotoUrl,
          expiresAt,
        });

        if (result.isNew) {
          newCount++;
        } else {
          updatedCount++;
        }
        accounts.push(result.data);
      }
    }

    return { accounts, newCount, updatedCount };
  }

  private async processTikTokAccount(
    userId: string,
    tokens: { accessToken: string; refreshToken?: string; openId?: string }
  ): Promise<ConnectResult> {
    const auth = this.getAuthProvider('tiktok_business');
    const userInfo = await auth.getUserInfo(tokens.accessToken);

    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 1);

    const result = await this.upsertAccount({
      userId,
      provider: 'tiktok_business',
      providerId: tokens.openId || userInfo.id,
      name: userInfo.displayName || 'TikTok User',
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      avatar: userInfo.avatarUrl,
      expiresAt,
    });

    return {
      accounts: [result.data],
      newCount: result.isNew ? 1 : 0,
      updatedCount: result.isNew ? 0 : 1,
    };
  }

  private async upsertAccount(
    data: Omit<SocialAccount, 'id'>
  ): Promise<{ data: SocialAccount; isNew: boolean }> {
    const existing = await this.repository.findByProviderAndId(
      data.userId,
      data.provider as PlatformProvider,
      data.providerId
    );

    if (existing) {
      const updated = await this.repository.update(existing.id!, data);
      return { data: updated, isNew: false };
    }

    const created = await this.repository.create(data);
    return { data: created, isNew: true };
  }

  private async checkAccountHealth(account: SocialAccount): Promise<HealthResult> {
    const now = new Date();
    if (account.expiresAt && account.expiresAt < now) {
      return {
        accountId: account.id!,
        status: 'error',
        message: 'Token expired',
      };
    }
    const warningThreshold = new Date();
    warningThreshold.setDate(warningThreshold.getDate() + 7);

    if (account.expiresAt && account.expiresAt < warningThreshold) {
      return {
        accountId: account.id!,
        status: 'warning',
        message: 'Token expiring soon',
      };
    }

    return {
      accountId: account.id!,
      status: 'healthy',
      message: 'Account is healthy',
    };
  }

  private invalidateUserCache(userId: string): void {
    this.cache.invalidate(`accounts:${userId}`);
  }
}
