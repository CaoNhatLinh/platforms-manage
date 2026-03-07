import { IAdapterFactoryPort } from '../../domain/ports/IAdapterFactoryPort';
import { ICachePort } from '../../domain/ports/ICachePort';
import { GetInsightsOptions, InsightType } from '../../domain/ports/IInsightProviderPort';
import { ILogger } from '../../domain/ports/ILogger';
import { ISocialAccountRepository } from '../../domain/ports/ISocialAccountRepository';
import { Platform as PlatformVO } from '../../domain/value-objects/Platform';
import { ValidationError } from '../../domain/errors/DomainError';
import { SocialAccount } from '../../types';
import { Platform, toPlatformName } from '../../types/platform.types';

import { PlatformExecutionService } from './PlatformExecutionService';

export class InsightsFetchService {
  private readonly activeDataFetches: Map<string, Promise<unknown>> = new Map();

  constructor(
    private readonly accountRepository: ISocialAccountRepository,
    private readonly adapterFactory: IAdapterFactoryPort,
    private readonly platformExecutionService: PlatformExecutionService,
    private readonly cache: ICachePort,
    private readonly logger: ILogger
  ) {}

  public async getOrFetchWithCoalescing<T>(
    cacheKey: string,
    ttl: number,
    fetcher: () => Promise<T>
  ): Promise<T> {
    const cached = await this.cache.get<T>(cacheKey);
    if (cached) {
      return cached;
    }
    if (this.activeDataFetches.has(cacheKey)) {
      this.logger.info(`Request coalesced for ${cacheKey}`, {
        action: 'getOrFetchWithCoalescing',
        businessId: 'system',
        platform: 'internal',
        requestId: '',
      });
      return this.activeDataFetches.get(cacheKey) as Promise<T>;
    }
    const fetchPromise = (async () => {
      try {
        const result = await fetcher();
        if (result) {
          await this.cache.set(cacheKey, result, ttl);
        }
        return result;
      } finally {
        this.activeDataFetches.delete(cacheKey);
      }
    })();

    this.activeDataFetches.set(cacheKey, fetchPromise);
    return fetchPromise;
  }

  public async fetchInsights<T, D = unknown>(
    userId: string,
    entityId: string,
    insightType: InsightType,
    emptyValueFactory: () => T,
    mapper: (data: D) => T,
    options: Partial<GetInsightsOptions> = {}
  ): Promise<T> {
    const accountId = entityId;
    const isPostContext = /^(fb_|ig_|tt_)/.test(entityId) || /^\d+_\d+$/.test(entityId);

    let account: SocialAccount | null = null;

    if (isPostContext) {
      const accounts = await this.accountRepository.findByUserId(userId);
      const provider = PlatformVO.getProviderFromId(entityId);
      if (provider) {
        account = accounts.find((a) => a.provider === provider) || null;
      }
      if (!account && accounts.length > 0) {
        account = accounts[0];
      }
    } else {
      const result = await this.validateAccount(accountId, userId);
      account = result.account;
    }

    if (!account?.accessToken || !account.providerId) {
      return emptyValueFactory();
    }
    const platform = toPlatformName(account.provider);
    const adapter = this.adapterFactory.getAdapter(PlatformVO.fromString(platform));

    if (!adapter) {
      return emptyValueFactory();
    }
    const operation = async (token: string): Promise<T> => {
      const targetId = isPostContext ? entityId : account.providerId;
      const result = await adapter.getInsights(insightType, {
        entityId: targetId,
        accessToken: token,
        period: options.period,
        since: options.since,
        until: options.until,
        limit: options.limit,
        sortBy: options.sortBy,
        contentType: options.contentType,
        metric: options.metric,
      });

      if (!result) {
        return emptyValueFactory();
      }
      try {
        return mapper(result.data as D);
      } catch (mapError) {
        this.logger.error('Failed to map insight data', {
          accountId: account.id!,
          action: 'fetchInsights',
          metadata: { error: mapError },
        });
        return emptyValueFactory();
      }
    };
    try {
      return await this.platformExecutionService.execute(
        account.id!,
        'fetch_insights',
        async (accessToken) => operation(accessToken)
      );
    } catch (error) {
      this.logger.error(`Failed to fetch insights`, {
        accountId: account.id!,
        action: 'fetchInsights',
        metadata: {
          error: error instanceof Error ? error.message : String(error),
          entityId,
          type: insightType,
        },
      });
      return emptyValueFactory();
    }
  }

  public async validateAccount(
    accountId: string,
    userId: string
  ): Promise<{ account: SocialAccount; platform: Platform }> {
    const account = await this.accountRepository.findById(accountId);

    if (!account) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'insights', action: 'validate_account' },
        `Account ${accountId} not found`
      );
    }

    if (account.userId !== userId) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'insights', action: 'validate_account' },
        `User ${userId} does not have access to account ${accountId}`
      );
    }

    if (!account.accessToken) {
      throw new ValidationError(
        { requestId: '', businessId: userId, platform: 'insights', action: 'validate_account' },
        `Account ${accountId} has no access token`
      );
    }

    const platform = toPlatformName(account.provider);

    return { account, platform };
  }
}
