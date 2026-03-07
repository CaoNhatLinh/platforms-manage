import { MediaEditData, PlatformSpecificOptions } from './BulkContent';

type PublishingContentType = 'post' | 'reel' | 'story';

interface TikTokPublishOptions {
  title?: string;
  privacyLevel?: 'PUBLIC_TO_EVERYONE' | 'MUTUAL_FOLLOW_FRIENDS' | 'SELF_ONLY';
  allowComments?: boolean;
  allowDuet?: boolean;
  allowStitch?: boolean;
}

interface InstagramPublishOptions {
  collaborators?: string[];
  locationId?: string;
  productTags?: { productId: string; x: number; y: number }[];
}

interface FacebookPublishOptions {
  targeting?: {
    geoLocations?: { countries?: string[] };
    locales?: string[];
    ageMin?: number;
    ageMax?: number;
  };
}

interface PublishingPlatformOptions {
  tiktok?: TikTokPublishOptions;
  instagram?: InstagramPublishOptions;
  facebook?: FacebookPublishOptions;
}

interface PublishingPlatformOverride {
  platform: string;
  content?: string;
  title?: string;
  mediaIndices?: number[];
  options?: PlatformSpecificOptions;
  scheduledTime?: Date | string;
  editData?: MediaEditData;
  mediaEditData?: { index: number; editData: MediaEditData }[];
}

interface PostPublishingMetadata {
  postId: string;
  userId: string;
  type: PublishingContentType;
  platformOptions?: PublishingPlatformOptions;
  platformOverrides?: PublishingPlatformOverride[];
  clientId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const createPublishingMetadata = (params: {
  postId: string;
  userId: string;
  type: PublishingContentType;
  platformOptions?: PublishingPlatformOptions;
  platformOverrides?: PublishingPlatformOverride[];
  clientId?: string;
}): PostPublishingMetadata => ({
  ...params,
  createdAt: new Date(),
  updatedAt: new Date(),
});

export {
  createPublishingMetadata,
  FacebookPublishOptions,
  InstagramPublishOptions,
  PostPublishingMetadata,
  PublishingContentType,
  PublishingPlatformOptions,
  PublishingPlatformOverride,
  TikTokPublishOptions,
};
