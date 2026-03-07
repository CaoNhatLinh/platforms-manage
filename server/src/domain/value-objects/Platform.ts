import { ValidationError } from '../errors';

enum PlatformType {
  FACEBOOK = 'facebook',
  GOOGLE = 'google',
  INSTAGRAM = 'instagram',
  TIKTOK = 'tiktok',
}

interface IdParseResult {
  providerId?: string;
  postId: string;
}

class Platform {
  private static readonly PREFIX_CONFIG: Record<
    string,
    {
      prefix: string;
      provider: string;
      type: PlatformType;
      parser?: (id: string, prefix: string) => IdParseResult;
    }
  > = {
      [PlatformType.FACEBOOK]: {
        prefix: 'fb_',
        provider: 'facebook_page',
        type: PlatformType.FACEBOOK,
        parser: (id: string, prefix: string) => {
          const parts = id.split('_');
          if (parts.length >= 3) {
            return { providerId: parts[1], postId: parts.slice(1).join('_') };
          }
          return { postId: id.substring(prefix.length) };
        },
      },
      [PlatformType.INSTAGRAM]: {
        prefix: 'ig_',
        provider: 'instagram_business',
        type: PlatformType.INSTAGRAM,
      },
      [PlatformType.TIKTOK]: {
        prefix: 'tiktok_',
        provider: 'tiktok_business',
        type: PlatformType.TIKTOK,
      },
      [PlatformType.GOOGLE]: {
        prefix: 'google_',
        provider: 'google_business',
        type: PlatformType.GOOGLE,
      },
    };

  private constructor(public readonly type: PlatformType) { }

  public static addPrefix = (id: string, type: PlatformType): string => {
    const config = Platform.PREFIX_CONFIG[type];
    if (!config || id.startsWith(config.prefix)) return id;
    return `${config.prefix}${id}`;
  };

  public static facebook = (): Platform => new Platform(PlatformType.FACEBOOK);

  public static fromProvider = (provider: string): Platform => {
    const mapping: Record<string, PlatformType> = {
      facebook_page: PlatformType.FACEBOOK,
      instagram_business: PlatformType.INSTAGRAM,
      google_business: PlatformType.GOOGLE,
      tiktok_business: PlatformType.TIKTOK,
    };
    const type = mapping[provider];
    if (type) return new Platform(type);

    throw new ValidationError(
      {
        requestId: '',
        businessId: '',
        platform: 'system',
        action: 'parse_provider',
        metadata: { inputProvider: provider, validProviders: Object.keys(mapping) },
      },
      `Unknown provider: ${provider}`
    );
  };

  public static fromString = (value: string): Platform => {
    const platformType = Object.values(PlatformType).find((type) => type === value.toLowerCase());
    if (platformType) return new Platform(platformType);

    throw new ValidationError(
      {
        requestId: '',
        businessId: '',
        platform: 'system',
        action: 'parse_platform',
        metadata: { inputValue: value, validPlatforms: Object.values(PlatformType) },
      },
      `Unknown platform: ${value}`
    );
  };

  public static getProviderFromId = (entityId: string): string | null => {
    const config = Object.values(Platform.PREFIX_CONFIG).find((c) => entityId.startsWith(c.prefix));
    return config ? config.provider : null;
  };

  public static getTypeFromId = (entityId: string): PlatformType | null => {
    const config = Object.values(Platform.PREFIX_CONFIG).find((c) => entityId.startsWith(c.prefix));
    return config ? config.type : null;
  };

  public static google = (): Platform => new Platform(PlatformType.GOOGLE);
  public static instagram = (): Platform => new Platform(PlatformType.INSTAGRAM);

  public static parseEntityId = (
    entityId: string
  ): { platform: PlatformType; providerId?: string; postId: string; prefix: string } | null => {
    const config = Object.values(Platform.PREFIX_CONFIG).find((c) => entityId.startsWith(c.prefix));
    if (!config) return null;

    const parseLogic =
      config.parser ||
      ((id, prefix) => ({ postId: id.substring(prefix.length), providerId: undefined }));
    const result = parseLogic(entityId, config.prefix);

    return {
      platform: config.type,
      providerId: result.providerId,
      postId: result.postId,
      prefix: config.prefix,
    };
  };

  public static stripPrefix = (entityId: string): string => {
    const config = Object.values(Platform.PREFIX_CONFIG).find((c) => entityId.startsWith(c.prefix));
    return config ? entityId.substring(config.prefix.length) : entityId;
  };

  public static tiktok = (): Platform => new Platform(PlatformType.TIKTOK);

  public equals = (other: Platform): boolean => this.type === other.type;
  public isFacebook = (): boolean => this.type === PlatformType.FACEBOOK;
  public isGoogle = (): boolean => this.type === PlatformType.GOOGLE;
  public isInstagram = (): boolean => this.type === PlatformType.INSTAGRAM;
  public isTikTok = (): boolean => this.type === PlatformType.TIKTOK;
  public toString = (): string => this.type;
}

export { Platform, PlatformType };
