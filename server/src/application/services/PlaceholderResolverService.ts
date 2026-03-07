import { IPlaceholderPresetRepository } from '../../domain/ports/IPlaceholderPresetRepository';
import { ILogger } from '../../domain/ports/ILogger';
import { PlaceholderPreset } from '../../domain/entities/PlaceholderPreset';
import { VALID_DYNAMIC_FORMULAS } from '../../domain/constants/placeholder';
import { PostContent } from '../../domain/value-objects/PostContent';

const PLACEHOLDER_REGEX = /\{([a-zA-Z_][a-zA-Z0-9_.]*)\}/g;

export class PlaceholderResolverService {
  private presetCache = new Map<string, { presets: PlaceholderPreset[]; expiresAt: number }>();
  private static readonly CACHE_TTL_MS = 60_000; // 60 seconds

  constructor(
    private readonly placeholderPresetRepository: IPlaceholderPresetRepository,
    private readonly logger: ILogger
  ) {}

  private async getPresetsForUser(userId: string): Promise<PlaceholderPreset[]> {
    const now = Date.now();
    const cached = this.presetCache.get(userId);
    if (cached && cached.expiresAt > now) {
      return cached.presets;
    }

    const presets = await this.placeholderPresetRepository.findAll({ userId });
    this.presetCache.set(userId, {
      presets,
      expiresAt: now + PlaceholderResolverService.CACHE_TTL_MS,
    });
    return presets;
  }

  private buildPresetMap(presets: PlaceholderPreset[]): Map<string, PlaceholderPreset> {
    const map = new Map<string, PlaceholderPreset>();
    for (const preset of presets) {
      map.set(preset.key, preset);
    }
    return map;
  }

  public invalidateCache(userId?: string): void {
    if (userId) {
      this.presetCache.delete(userId);
    } else {
      this.presetCache.clear();
    }
  }

  public async resolvePostContent(
    userId: string,
    content: PostContent
  ): Promise<PostContent> {
    if (!content || !content.text) {
      return content;
    }

    if (!PLACEHOLDER_REGEX.test(content.text)) {
      return content;
    }

    PLACEHOLDER_REGEX.lastIndex = 0;

    const resolvedText = await this.resolveText(userId, content.text);
    return PostContent.create(resolvedText, content.link);
  }

  public async resolveText(userId: string, text: string): Promise<string> {
    if (!text) return text;
    if (!PLACEHOLDER_REGEX.test(text)) {
      return text;
    }
    PLACEHOLDER_REGEX.lastIndex = 0;

    try {
      const presets = await this.getPresetsForUser(userId);
      const presetMap = this.buildPresetMap(presets);
      const result = text.replace(PLACEHOLDER_REGEX, (fullMatch, key: string) => {
        if (this.isDynamicFormula(key)) {
          const dynamicValue = this.resolveDynamicFormula(key);
          if (dynamicValue !== null) {
            return dynamicValue;
          }
        }

        const preset = presetMap.get(key);
        if (preset) {
          if (preset.isDynamic) {
            const dynamicValue = this.resolveDynamicFormula(key);
            return dynamicValue ?? fullMatch;
          }
          return preset.sampleValue || fullMatch;
        }
        this.logger.debug(`Placeholder not found: ${key}`, {
          requestId: 'placeholder-resolver',
          businessId: userId,
          metadata: { key },
        });
        return fullMatch;
      });

      return result;
    } catch (error) {
      this.logger.error(
        'Failed to resolve placeholders, returning original text',
        {
          requestId: 'placeholder-resolver',
          businessId: userId,
          platform: 'system',
          action: 'resolve_placeholders',
        },
        error as Error
      );
      return text;
    }
  }

  public async resolveFirstComment(
    userId: string,
    firstComment: string | undefined | null
  ): Promise<string | undefined | null> {
    if (!firstComment) return firstComment;
    return this.resolveText(userId, firstComment);
  }

  private isDynamicFormula(key: string): boolean {
    return VALID_DYNAMIC_FORMULAS.includes(key);
  }

  private resolveDynamicFormula(key: string): string | null {
    const now = new Date();

    switch (key) {
      case 'date.now':
      case 'date.today':
        return now.toLocaleDateString('vi-VN');

      case 'date.tomorrow': {
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        return tomorrow.toLocaleDateString('vi-VN');
      }

      case 'time.now':
        return now.toLocaleTimeString('en-US', {
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });

      case 'random.number':
        return String(Math.floor(Math.random() * 10000));

      case 'account.name':
      case 'account.id':
      case 'user.name':
        return null;

      default:
        return null;
    }
  }

  public async resolveTextWithContext(
    userId: string,
    text: string,
    context: {
      accountName?: string;
      accountId?: string;
      userName?: string;
    }
  ): Promise<string> {
    if (!text) return text;
    if (!PLACEHOLDER_REGEX.test(text)) return text;
    PLACEHOLDER_REGEX.lastIndex = 0;

    try {
      const presets = await this.getPresetsForUser(userId);
      const presetMap = this.buildPresetMap(presets);

      const result = text.replace(PLACEHOLDER_REGEX, (fullMatch, key: string) => {
        if (key === 'account.name' && context.accountName) return context.accountName;
        if (key === 'account.id' && context.accountId) return context.accountId;
        if (key === 'user.name' && context.userName) return context.userName;

        if (this.isDynamicFormula(key)) {
          const dynamicValue = this.resolveDynamicFormula(key);
          if (dynamicValue !== null) return dynamicValue;
        }

        const preset = presetMap.get(key);
        if (preset) {
          if (preset.isDynamic) {
            const dynamicValue = this.resolveDynamicFormula(key);
            return dynamicValue ?? fullMatch;
          }
          return preset.sampleValue || fullMatch;
        }

        return fullMatch;
      });

      return result;
    } catch (error) {
      this.logger.error(
        'Failed to resolve placeholders with context',
        {
          requestId: 'placeholder-resolver',
          businessId: userId,
          platform: 'system',
          action: 'resolve_placeholders_with_context',
        },
        error as Error
      );
      return text;
    }
  }
}
