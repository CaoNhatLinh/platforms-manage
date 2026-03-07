
export enum Feature {
  AI_CONTENT_GENERATION = 'ai.content_generation',
  AI_IMAGE_GENERATION = 'ai.image_generation',
  BULK_CREATE = 'bulk.create',
  APPROVAL_WORKFLOW = 'approval.workflow',
  PLATFORM_TIKTOK = 'platform.tiktok',
  PLATFORM_GOOGLE = 'platform.google',
  INSIGHTS_DASHBOARD = 'insights.dashboard',
  MEDIA_LIBRARY_ADVANCED = 'media_library.advanced',
  CAPTION_TEMPLATES = 'caption_templates',
  SCHEDULE_GROUPS = 'schedule_groups',
  PLACEHOLDER_PRESETS = 'placeholder_presets',
  RSS_FEEDS = 'rss.feeds',
}

interface FeatureConfig {
  enabled: boolean;
  allowedUsers?: string[];
  blockedUsers?: string[];
  rolloutPercentage?: number;
}
class FeatureFlagManager {
  private flags: Map<Feature, FeatureConfig> = new Map();

  constructor() {
    this.initDefaults();
  }

  private initDefaults(): void {
    const allEnabled: [Feature, FeatureConfig][] = Object.values(Feature).map((f) => [
      f as Feature,
      { enabled: true },
    ]);
    this.flags = new Map(allEnabled);
  }
  isEnabled(feature: Feature, userId?: string): boolean {
    const config = this.flags.get(feature);
    if (!config) return false;
    if (!config.enabled) return false;
    if (userId && config.blockedUsers?.includes(userId)) return false;
    if (userId && config.allowedUsers?.includes(userId)) return true;
    if (config.rolloutPercentage !== undefined && userId) {
      const hash = this.simpleHash(userId + feature);
      return (hash % 100) < config.rolloutPercentage;
    }

    return true;
  }
  setFlag(feature: Feature, config: Partial<FeatureConfig>): void {
    const existing = this.flags.get(feature) || { enabled: true };
    this.flags.set(feature, { ...existing, ...config });
  }
  getAllFlags(): Record<string, FeatureConfig> {
    const result: Record<string, FeatureConfig> = {};
    this.flags.forEach((config, feature) => {
      result[feature] = config;
    });
    return result;
  }
  private simpleHash(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash |= 0; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }
}

export const featureFlags = new FeatureFlagManager();
