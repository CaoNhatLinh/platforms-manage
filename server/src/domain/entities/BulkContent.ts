interface BulkPost {
  clientId: string;
  title: string;
  content?: string;
  link?: string;
  media?: BulkMediaItem[];
  platforms: string[];
  accountIds?: string[];
  scheduledTime?: Date;
  scheduleTimes?: Date[];
  isDraft?: boolean;
  platformOverrides?: PlatformOverride[];
  platformOptions?: PlatformSpecificOptions;
  firstComment?: string;
  requireApproval?: boolean;
}

interface TikTokOptions {
  privacyLevel?: 'PUBLIC' | 'FRIENDS_ONLY' | 'SELF_ONLY';
  disableComment?: boolean;
  disableDuet?: boolean;
  disableStitch?: boolean;
  title?: string;
}

interface FacebookOptions {
  title?: string;
  linkTitle?: string;
  linkCaption?: string;
  feedTargeting?: {
    age_min?: number;
    geo_locations?: Record<string, unknown>;
  };
}

interface GoogleOptions {
  topicType?: 'STANDARD' | 'EVENT' | 'OFFER' | 'ALERT';
  event?: {
    title: string;
    startDate?: string | Date;
    endDate?: string | Date;
  };
  offer?: {
    couponCode?: string;
    redeemUrl?: string;
    termsConditions?: string;
  };
  callToAction?: {
    actionType: string;
    url?: string;
  };
}

interface YouTubeOptions {
  privacyStatus?: 'public' | 'private' | 'unlisted';
  madeForKids?: boolean;
  tags?: string[];
}

interface InstagramOptions {
  locationId?: string;
  usertags?: { user_id: number; position: [number, number] }[];
}

interface PlatformSpecificOptions {
  tiktok?: TikTokOptions;
  facebook?: FacebookOptions;
  google?: GoogleOptions;
  youtube?: YouTubeOptions;
  instagram?: InstagramOptions;
  [key: string]: TikTokOptions | FacebookOptions | GoogleOptions | YouTubeOptions | InstagramOptions | undefined;
}

interface MediaEditData {
  crop?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  filters?: {
    brightness?: number;
    contrast?: number;
    saturation?: number;
  };
  cropX?: number;
  cropY?: number;
  cropWidth?: number;
  cropHeight?: number;
  targetWidth?: number;
  targetHeight?: number;
  quality?: number;
  trimStart?: number;
  trimEnd?: number;
  volume?: number;
  isMuted?: boolean;
  trim?: {
    start: number;
    end: number;
  };
  audio?: {
    volume?: number;
    muted?: boolean;
  };
  platformSettings?: PlatformSpecificOptions;
}

interface BulkMediaItem {
  url?: string;
  uploadIndex?: number;
  url_filePath?: string;
  url_mimeType?: string;
  thumbnail?: string;
  mimeType?: string;
  editData?: MediaEditData;
  type: 'image' | 'video';
}

interface PlatformOverride {
  platform: string;
  media?: BulkMediaItem[];
  title?: string;
  content?: string;
  scheduledTime?: Date;
  scheduleTimes?: Date[];
  isDraft?: boolean;
  editData?: MediaEditData;
  firstComment?: string;
  options?: PlatformSpecificOptions;
}

interface BulkReel {
  clientId: string;
  title: string;
  content?: string | { text: string };
  media: BulkMediaItem;
  platforms: string[];
  accountIds?: string[];
  scheduledTime?: Date;
  scheduleTimes?: Date[];
  isDraft?: boolean;
  platformOptions?: PlatformSpecificOptions;
  platformOverrides?: PlatformOverride[];
  firstComment?: string;
}

interface BulkStory {
  clientId: string;
  media: BulkMediaItem[];
  platforms: string[];
  accountIds?: string[];
  scheduledTime?: Date;
  scheduleTimes?: Date[];
  isDraft?: boolean;
  platformOptions?: PlatformSpecificOptions;
  platformOverrides?: PlatformOverride[];
}

interface BulkContentRequest {
  userId: string;
  scheduledTime?: Date;
  posts?: BulkPost[];
  reels?: BulkReel[];
  stories?: BulkStory[];
}

interface BulkItemResult {
  itemId: string;
  platform: string;
  accountId: string;
  accountName?: string;
  success: boolean;
  status?: string;
  message?: string;
  platformId?: string;
  dbPostId?: string;
  error?: string;
  recoverySuggestion?: {
    action: 'RETRY' | 'RECONNECT_ACCOUNT' | 'CONTACT_SUPPORT' | 'ADJUST_CONTENT';
    message: string;
    automated?: boolean;
  };
  timestamp: Date;
}

interface BulkContentResult {
  successCount: number;
  failureCount: number;
  details: BulkItemResult[];
}

interface BulkRetryRequest {
  itemId: string;
  failedPlatforms: string[];
  originalPayload: BulkContentRequest;
}

type BulkItem = BulkPost | BulkReel | BulkStory;

interface BulkItemBase {
  clientId: string;
  content?: string | { text: string };
  title?: string;
  reelTitle?: string;
  link?: string;
  media?: BulkMediaItem[];
  platforms: string[];
  accountIds?: string[];
  scheduledTime?: Date;
  scheduleTimes?: Date[];
  isDraft?: boolean;
  platformOptions?: PlatformSpecificOptions;
  platformOverrides?: PlatformOverride[];
  firstComment?: string;
}

export {
  BulkContentRequest,
  BulkContentResult,
  BulkItem,
  BulkItemBase,
  BulkItemResult,
  BulkMediaItem,
  BulkPost,
  BulkReel,
  BulkRetryRequest,
  BulkStory,
  FacebookOptions,
  GoogleOptions,
  InstagramOptions,
  MediaEditData,
  PlatformOverride,
  PlatformSpecificOptions,
  TikTokOptions,
  YouTubeOptions,
};
