/**
 * Bulk Create API - TypeScript Types
 * 
 * Use these types for type-safe bulk content creation
 */

// ============================================
// Media & Edit Data Types
// ============================================

export interface MediaEditData {
  /** Crop coordinates (pixels) */
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  
  /** Image/Video filters */
  filters?: {
    /** Brightness: 0.0 (black) to 2.0 (very bright), 1.0 = normal */
    brightness?: number;
    /** Contrast: 0.0 (no contrast) to 2.0 (high contrast), 1.0 = normal */
    contrast?: number;
    /** Saturation: 0.0 (grayscale) to 2.0 (very saturated), 1.0 = normal */
    saturation?: number;
  };
  
  /** Platform-specific settings */
  platformSettings?: Record<string, any>;
}

export interface MediaItem {
  /** Media URL (uploaded or external) */
  url: string;
  
  /** Media type */
  type: 'image' | 'video';
  
  /** Optional thumbnail for videos */
  thumbnail?: string;
  
  /** MIME type (e.g., 'image/jpeg', 'video/mp4') */
  mimeType?: string;
  
  /** Edit data for this specific media */
  editData?: MediaEditData;
}

// ============================================
// Platform Override Types
// ============================================

export interface PlatformOverride {
  /** Platform/Account ID to override */
  platform: string;
  
  /** Custom media for this platform */
  media?: MediaItem[];
  
  /** Custom title for this platform */
  title?: string;
  
  /** Custom content for this platform */
  content?: string;
  
  /** Custom schedule for this platform */
  scheduleAt?: Date | string;
  
  /** Custom draft status for this platform */
  isDraft?: boolean;
  
  /** Platform-specific edit data */
  editData?: MediaEditData;
}

// ============================================
// Content Types
// ============================================

export interface BulkPost {
  /** Unique client-side identifier */
  clientId: string;
  
  /** Post title/caption (default for all platforms) */
  title: string;
  
  /** Post content (default for all platforms) */
  content?: string;
  
  /** Media items (default for all platforms) */
  media?: MediaItem[];
  
  /** Target platforms (account IDs or provider names) */
  platforms: string[];
  
  /** Global schedule time (can be overridden per platform) */
  scheduleAt?: Date | string;
  
  /** Draft flag (can be overridden per platform) */
  isDraft?: boolean;
  
  /** Platform-specific overrides */
  platformOverrides?: PlatformOverride[];
  
  /** Optional link */
  link?: string;
}

export interface BulkReel {
  /** Unique client-side identifier */
  clientId: string;
  
  /** Reel title */
  title: string;
  
  /** Video URL */
  videoUrl: string;
  
  /** Optional thumbnail URL */
  thumbnailUrl?: string;
  
  /** Target platforms */
  platforms: string[];
  
  /** Global schedule time */
  scheduleAt?: Date | string;
  
  /** Draft flag */
  isDraft?: boolean;
  
  /** Platform-specific overrides */
  platformOverrides?: PlatformOverride[];
}

export interface BulkStory {
  /** Unique client-side identifier */
  clientId: string;
  
  /** Story media items */
  media: MediaItem[];
  
  /** Target platforms */
  platforms: string[];
  
  /** Global schedule time */
  scheduleAt?: Date | string;
  
  /** Draft flag */
  isDraft?: boolean;
  
  /** Platform-specific overrides */
  platformOverrides?: PlatformOverride[];
}

// ============================================
// Request & Response Types
// ============================================

export interface BulkContentRequest {
  /** User ID initiating the request */
  userId: string;
  
  /** Global schedule time (can be overridden per item/platform) */
  scheduleAt?: Date | string;
  
  /** Posts to create */
  posts?: BulkPost[];
  
  /** Reels to create */
  reels?: BulkReel[];
  
  /** Stories to create */
  stories?: BulkStory[];
}

export interface BulkItemResult {
  /** Client ID of the original item */
  itemId: string;
  
  /** Platform name (facebook, instagram, tiktok, etc.) */
  platform: string;
  
  /** Account ID used */
  accountId: string;
  
  /** Account display name */
  accountName?: string;
  
  /** Success status */
  success: boolean;
  
  /** Platform-specific post ID (if successful) */
  platformId?: string;
  
  /** Error message (if failed) */
  error?: string;
  
  /** Processing timestamp */
  timestamp: Date | string;
}

export interface BulkContentResult {
  /** Number of successful operations */
  successCount: number;
  
  /** Number of failed operations */
  failureCount: number;
  
  /** Detailed results per item per platform */
  details: BulkItemResult[];
}

export interface BulkCreateResponse {
  success: boolean;
  data: BulkContentResult;
}

// ============================================
// Retry Types
// ============================================

export interface BulkRetryRequest {
  /** Original item ID */
  itemId: string;
  
  /** List of failed platform identifiers */
  failedPlatforms: string[];
  
  /** Original payload to retry */
  originalPayload: BulkContentRequest;
}

// ============================================
// Helper Types
// ============================================

export type PlatformId = string; // e.g., "facebook_page_1", "instagram_profile_1"
export type PlatformProvider = 'facebook' | 'instagram' | 'tiktok' | 'google';

export interface SocialAccount {
  id: string;
  provider: PlatformProvider;
  providerId: string;
  name: string;
  accessToken: string;
}

// ============================================
// Builder Pattern (Optional - for easier usage)
// ============================================

export class BulkPostBuilder {
  private post: BulkPost;

  constructor(clientId: string, title: string) {
    this.post = {
      clientId,
      title,
      platforms: [],
    };
  }

  content(text: string): this {
    this.post.content = text;
    return this;
  }

  media(media: MediaItem[]): this {
    this.post.media = media;
    return this;
  }

  addMedia(url: string, type: 'image' | 'video', editData?: MediaEditData): this {
    if (!this.post.media) this.post.media = [];
    this.post.media.push({ url, type, editData });
    return this;
  }

  platforms(platforms: string[]): this {
    this.post.platforms = platforms;
    return this;
  }

  addPlatform(platform: string): this {
    this.post.platforms.push(platform);
    return this;
  }

  schedule(date: Date): this {
    this.post.scheduleAt = date;
    return this;
  }

  draft(): this {
    this.post.isDraft = true;
    return this;
  }

  overridePlatform(override: PlatformOverride): this {
    if (!this.post.platformOverrides) this.post.platformOverrides = [];
    this.post.platformOverrides.push(override);
    return this;
  }

  build(): BulkPost {
    return this.post;
  }
}

// ============================================
// Example Usage
// ============================================

/*
// Example 1: Simple bulk post
const simplePost = new BulkPostBuilder('post_001', 'Check out our new product!')
  .content('Amazing features and great price!')
  .addMedia('https://cdn.com/image.jpg', 'image')
  .platforms(['facebook_page_1', 'instagram_profile_1'])
  .build();

// Example 2: Complex post with platform-specific settings
const complexPost = new BulkPostBuilder('post_002', 'Multi-platform campaign')
  .content('Default content for all platforms')
  .addMedia('https://cdn.com/image1.jpg', 'image', {
    crop: { x: 100, y: 50, width: 800, height: 800 },
    filters: { brightness: 1.2, contrast: 1.1 }
  })
  .platforms(['facebook_page_1', 'instagram_profile_1', 'tiktok_account_1'])
  .overridePlatform({
    platform: 'facebook_page_1',
    scheduleAt: new Date('2026-01-07T10:00:00Z')
  })
  .overridePlatform({
    platform: 'instagram_profile_1',
    isDraft: false
  })
  .overridePlatform({
    platform: 'tiktok_account_1',
    media: [{
      url: 'https://cdn.com/tiktok_video.mp4',
      type: 'video',
      editData: { filters: { saturation: 1.3 } }
    }],
    scheduleAt: new Date('2026-01-07T10:00:00Z')
  })
  .build();

// Example 3: Create request
const request: BulkContentRequest = {
  userId: 'user123',
  posts: [simplePost, complexPost]
};

// Example 4: API call
const response = await fetch('/api/bulk/create', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': 'Bearer YOUR_TOKEN'
  },
  body: JSON.stringify(request)
});

const result: BulkCreateResponse = await response.json();
console.log('Success:', result.data.successCount);
console.log('Failed:', result.data.failureCount);
console.log('Details:', result.data.details);
*/
