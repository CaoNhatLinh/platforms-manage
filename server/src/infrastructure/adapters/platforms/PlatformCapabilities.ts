/**
 * Platform Capabilities Implementations
 *
 * Concrete implementations of IPlatformCapabilities for each supported platform.
 */

import { IPlatformCapabilities } from '@domain/ports/IPlatformCapabilities';
import { DomainError, ValidationError, ErrorCode, ErrorSeverity } from '@domain/errors';

export class FacebookCapabilities implements IPlatformCapabilities {
  readonly platformName = 'facebook';

  supportsNativeScheduling(): boolean {
    return false; // Disabled to prevent duplication. Use Server-side Cron.
  }

  supportsStories(): boolean {
    return true;
  }

  getMaxContentLength(): number {
    return 63206;
  }

  getMaxScheduleDays(): number {
    return 30;
  }

  getSupportedMediaTypes(): ('image' | 'video' | 'carousel' | 'link' | 'text')[] {
    return ['image', 'video', 'carousel'];
  }

  getMaxMediaCount(): number {
    return 10;
  }

  supportsFirstComment(postType?: string): boolean {
    // Facebook: First Comment supported on Feed and Reel, NOT Story
    if (postType === 'story') {
      return false;
    }
    return true;
  }

  getAIPlatformRules(): string {
    return `PLATFORM RULES (FACEBOOK):
- Start with an attention-grabbing hook
- Use bolding for key announcements (if supported) or CAPS for headers
- Focus on storytelling and community engagement
- Ask engaging questions to boost interaction
- Keep formatting conversational`;
  }
}

export class InstagramCapabilities implements IPlatformCapabilities {
  readonly platformName = 'instagram';

  supportsNativeScheduling(): boolean {
    return false; // Instagram requires cron-based scheduling
  }

  supportsStories(): boolean {
    return true;
  }

  getMaxContentLength(): number {
    return 2200;
  }

  getMaxScheduleDays(): number {
    return 75;
  }

  getSupportedMediaTypes(): ('image' | 'video' | 'carousel' | 'link' | 'text')[] {
    return ['image', 'video', 'carousel'];
  }

  getMaxMediaCount(): number {
    return 10;
  }

  supportsFirstComment(postType?: string): boolean {
    // Instagram: First Comment supported on Feed and Reel, NOT Story
    if (postType === 'story') {
      return false;
    }
    return true;
  }

  getAIPlatformRules(): string {
    return `PLATFORM RULES (INSTAGRAM):
- FIRST LINE is CRUCIAL (shows before "more") -> Make it scroll-stopping
- Use visual and aesthetic language
- Use strategic line breaks for readability (clean layout)
- Bullet points (•) behave better than long paragraphs`;
  }
}

export class TikTokCapabilities implements IPlatformCapabilities {
  readonly platformName = 'tiktok';

  supportsNativeScheduling(): boolean {
    return false; // TikTok requires cron-based scheduling
  }

  supportsStories(): boolean {
    return false; // TikTok doesn't have stories (only videos)
  }

  getMaxContentLength(): number {
    return 2200;
  }

  getMaxScheduleDays(): number {
    return 30;
  }

  getSupportedMediaTypes(): ('image' | 'video' | 'carousel' | 'link' | 'text')[] {
    return ['video', 'image']; // TikTok supports video and photo carousel posts
  }

  getMaxMediaCount(): number {
    return 35; // 1 video OR up to 35 photos per post
  }

  supportsFirstComment(postType?: string): boolean {
    // TikTok: First Comment supported on all content types (Videos/Reels)
    return true;
  }

  getAIPlatformRules(): string {
    return `PLATFORM RULES (TIKTOK):
- Keep it SHORT and PUNCHY (Attention span < 3s)
- Use trending language/slang appropriately
- Sound conversational like talking to a friend
- Create FOMO or curiosity immediately`;
  }
}

export class GoogleCapabilities implements IPlatformCapabilities {
  readonly platformName = 'google';

  supportsNativeScheduling(): boolean {
    return false; // Google Business Profile uses cron
  }

  supportsStories(): boolean {
    return false;
  }

  getMaxContentLength(): number {
    return 1500;
  }

  getMaxScheduleDays(): number {
    return 365;
  }

  getSupportedMediaTypes(): ('image' | 'video' | 'carousel' | 'link' | 'text')[] {
    return ['image', 'video'];
  }

  getMaxMediaCount(): number {
    return 10;
  }

  supportsFirstComment(postType?: string): boolean {
    // Google: First Comment NOT supported (no comment API)
    return false;
  }

  getAIPlatformRules(): string {
    return `PLATFORM RULES (GOOGLE BUSINESS):
- Focus on VALUE, BENEFITS, and LOCAL SEO
- Professional but approachable tone
- Include specific details (hours, offers, location)
- No "viral" slang, keep it informative`;
  }
}

/**
 * Platform Capabilities Factory
 *
 * Returns the appropriate capabilities instance based on provider string.
 */
export class PlatformCapabilitiesFactory {
  private static readonly capabilities = new Map<string, IPlatformCapabilities>([
    ['facebook', new FacebookCapabilities()],
    ['facebook_page', new FacebookCapabilities()],
    ['instagram', new InstagramCapabilities()],
    ['instagram_business', new InstagramCapabilities()],
    ['tiktok', new TikTokCapabilities()],
    ['tiktok_business', new TikTokCapabilities()],
    ['google', new GoogleCapabilities()],
    ['google_business', new GoogleCapabilities()],
  ]);

  public static getCapabilities(provider: string): IPlatformCapabilities {
    const capabilities = this.capabilities.get(provider);

    if (!capabilities) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: '',
          platform: 'system',
          action: 'get_capabilities',
          metadata: { provider, availableProviders: Array.from(this.capabilities.keys()) },
        },
        `Unknown platform provider: ${provider}`
      );
    }

    return capabilities;
  }

  /**
   * Check if platform supports native scheduling (eliminates hardcoded conditionals)
   */
  public static supportsNativeScheduling(provider: string): boolean {
    return this.getCapabilities(provider).supportsNativeScheduling();
  }

  /**
   * Get canonical platform name from provider string
   * Maps provider aliases to standard platform names
   *
   * @example
   * getPlatformName('facebook_page') => 'facebook'
   * getPlatformName('instagram_business') => 'instagram'
   */
  public static getPlatformName(provider: string): string {
    return this.getCapabilities(provider).platformName;
  }

  /**
   * Check if platform requires special token refresh handling
   * (e.g., TikTok needs to refresh avatar URL on token refresh)
   */
  public static requiresSpecialTokenRefresh(provider: string): boolean {
    const platformName = this.getPlatformName(provider);
    return platformName === 'tiktok';
  }
}
