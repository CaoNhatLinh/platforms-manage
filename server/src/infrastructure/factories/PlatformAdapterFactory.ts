import { IAdapterFactoryPort } from '../../domain/ports/IAdapterFactoryPort';
import { ILogger } from '../../domain/ports/ILogger';
import { IPlatformAdapter } from '../../domain/ports/IPlatformAdapter';
import { Platform } from '../../domain/value-objects/Platform';
import { DomainError, ErrorCode, ErrorSeverity } from '../../domain/errors/DomainError';
import { createLogger } from '../../utils/logger';
import { FacebookAdapter } from '../adapters/platforms/FacebookAdapter';
import { GoogleAdapter } from '../adapters/platforms/GoogleAdapter';
import { InstagramAdapter } from '../adapters/platforms/InstagramAdapter';
import { TikTokAdapter } from '../adapters/platforms/TikTokAdapter';
import { CircuitBreakerRegistry, CircuitBreakerOpenError } from '../resilience/CircuitBreaker';

type HttpClient = (url: string, options: RequestInit) => Promise<Response>;

function createProtectedHttpClient(baseClient: HttpClient, platformName: string): HttpClient {
  const breaker = CircuitBreakerRegistry.getBreaker(platformName, {
    failureThreshold: 5,
    resetTimeout: 30000,
    halfOpenRequests: 3,
  });

  return async (url: string, options: RequestInit): Promise<Response> => {
    return breaker.execute(async () => {
      const response = await baseClient(url, options);
      if (response.status >= 500) {
        throw new DomainError({
          code: ErrorCode.PLATFORM_ERROR,
          severity: ErrorSeverity.HIGH,
          safeMessage: `Server error: ${response.status}`,
          context: { requestId: '', businessId: 'system', platform: platformName, action: 'http_request' },
          isRecoverable: true,
        });
      }
      return response;
    });
  };
}

export class PlatformAdapterFactory implements IAdapterFactoryPort {
  private readonly adapters: Map<string, IPlatformAdapter> = new Map();


  private static readonly ADAPTER_REGISTRY = new Map<
    string,
    new (httpClient: HttpClient, logger: ILogger, baseUrl?: string) => IPlatformAdapter
  >([
    ['facebook', FacebookAdapter as unknown as new (httpClient: HttpClient, logger: ILogger, baseUrl?: string) => IPlatformAdapter],
    ['instagram', InstagramAdapter as unknown as new (httpClient: HttpClient, logger: ILogger, baseUrl?: string) => IPlatformAdapter],
    ['tiktok', TikTokAdapter as unknown as new (httpClient: HttpClient, logger: ILogger, baseUrl?: string) => IPlatformAdapter],
    ['google', GoogleAdapter as unknown as new (httpClient: HttpClient, logger: ILogger, baseUrl?: string) => IPlatformAdapter],
  ]);
  private static readonly SUPPORTED_PLATFORMS = ['facebook', 'instagram', 'tiktok', 'google'];

  constructor(
    private readonly httpClient: HttpClient,
    private readonly logger: ILogger
  ) {}

  public getAdapter(platform: Platform): IPlatformAdapter {
    const key = platform.type;
    if (this.adapters.has(key)) {
      return this.adapters.get(key)!;
    }
    const AdapterClass = PlatformAdapterFactory.ADAPTER_REGISTRY.get(key);
    if (!AdapterClass) {
      throw new DomainError({
        code: ErrorCode.OPERATION_NOT_SUPPORTED,
        severity: ErrorSeverity.MEDIUM,
        safeMessage: `Unsupported platform: ${platform.type}. Supported: ${PlatformAdapterFactory.SUPPORTED_PLATFORMS.join(', ')}`,
        context: { requestId: '', businessId: 'system', platform: platform.type, action: 'get_adapter' },
        isRecoverable: false,
      });
    }
    const protectedClient = createProtectedHttpClient(this.httpClient, key);
    const adapter = new AdapterClass(protectedClient, this.logger);

    this.adapters.set(key, adapter);
    return adapter;
  }

  public findAdapterForPostId(postId: string): IPlatformAdapter | null {
    for (const platformType of PlatformAdapterFactory.SUPPORTED_PLATFORMS) {
      const platform = Platform.fromString(platformType);
      const adapter = this.getAdapter(platform);
      if (adapter.canHandle(postId)) {
        return adapter;
      }
    }
    return null;
  }

  public getAllAdapters(): IPlatformAdapter[] {
    return PlatformAdapterFactory.SUPPORTED_PLATFORMS.map((type) =>
      this.getAdapter(Platform.fromString(type))
    );
  }

  public isSupported(platform: Platform): boolean {
    return PlatformAdapterFactory.ADAPTER_REGISTRY.has(platform.type);
  }

  public static registerAdapter(
    platformType: string,
    AdapterClass: new (httpClient: HttpClient, logger: ILogger) => IPlatformAdapter
  ): void {
    PlatformAdapterFactory.ADAPTER_REGISTRY.set(platformType, AdapterClass);
    if (!PlatformAdapterFactory.SUPPORTED_PLATFORMS.includes(platformType)) {
      PlatformAdapterFactory.SUPPORTED_PLATFORMS.push(platformType);
    }
  }

  public getCircuitBreakerStats() {
    return CircuitBreakerRegistry.getAllStats();
  }
}

export const platformAdapterFactory = new PlatformAdapterFactory(async (url, options) => {
  const fetch = (await import('node-fetch')).default;
  return fetch(url, options as unknown as import('node-fetch').RequestInit) as unknown as Response;
}, createLogger('PlatformAdapterFactory'));
