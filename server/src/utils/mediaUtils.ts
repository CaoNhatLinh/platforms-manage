import {
  VIDEO_EXTENSIONS,
  IMAGE_EXTENSIONS,
  VIDEO_URL_PATTERNS,
  CLOUDINARY_VIDEO_THUMBNAIL_TRANSFORM,
  BaseMediaItem as MediaItem,
  InternalMediaType,
  PlatformMediaType,
} from '../constants/media.constants';
import { GooglePost } from '../types/platform/google.types';
import { InstagramMedia } from '../types/platform/instagram.types';
import { RawStoryData } from '../types/platform/story.types';
import { TikTokVideo } from '../types/platform/tiktok.types';
const ARRAY_LENGTH = {
  EMPTY: 0,
  SINGLE: 1,
} as const;

const ARRAY_INDEX = {
  FIRST: 0,
} as const;
interface FacebookPostLike {
  id: string;
  source?: string;
  full_picture?: string;
  attachments?: {
    data: {
      media?: {
        image?: { src: string };
        source?: string;
      };
      type?: string;
      url?: string;
      target?: { url: string };
      subattachments?: {
        data: {
          media?: {
            image?: { src: string };
            source?: string;
          };
          type?: string;
          url?: string;
        }[];
      };
    }[];
  };
}
export type { MediaItem, InternalMediaType, PlatformMediaType };
export const isVideoUrl = (url: string): boolean => {
  if (url === undefined || url === null || url.trim() === '') {
    return false;
  }
  const lowered = url.toLowerCase();
  return (
    VIDEO_EXTENSIONS.some((ext) => lowered.endsWith(`.${ext}`)) ||
    VIDEO_URL_PATTERNS.some((pattern) => lowered.includes(pattern))
  );
};
export const isImageUrl = (url: string): boolean => {
  if (url === undefined || url === null || url.trim() === '') {
    return false;
  }
  const lowered = url.toLowerCase();
  return IMAGE_EXTENSIONS.some((ext) => lowered.endsWith(`.${ext}`));
};
export const getMediaType = (url: string): 'video' | 'image' | 'unknown' => {
  if (isVideoUrl(url)) {
    return 'video';
  }
  if (isImageUrl(url)) {
    return 'image';
  }
  return 'unknown';
};
export const normalizeMediaType = (platformType: string): 'video' | 'image' => {
  const upper = platformType?.toUpperCase() ?? '';
  if (upper === 'VIDEO' || upper === 'REELS') {
    return 'video';
  }
  return 'image';
};
export const getVideoThumbnail = (videoUrl: string): string => {
  if (
    videoUrl === undefined ||
    videoUrl === null ||
    videoUrl === '' ||
    !videoUrl.includes('cloudinary.com')
  ) {
    return videoUrl;
  }
  return videoUrl
    .replace('/video/upload/', `/video/upload/${CLOUDINARY_VIDEO_THUMBNAIL_TRANSFORM}/`)
    .replace(/\.(mp4|mov|avi|mkv|webm)$/i, '.jpg');
};
export const buildMediaFromUrls = (
  urls: string[] | undefined,
  fallbackThumbnail?: string
): MediaItem[] => {
  if (urls === undefined || urls === null || urls.length === ARRAY_LENGTH.EMPTY) {
    return [];
  }

  return urls.map((url) => ({
    type: isVideoUrl(url) ? ('video' as const) : ('image' as const),
    url,
    thumbnailUrl: isVideoUrl(url) ? getVideoThumbnail(url) : (fallbackThumbnail ?? url),
  }));
};
const processVideoAttachment = (
  attachment: NonNullable<FacebookPostLike['attachments']>['data'][typeof ARRAY_INDEX.FIRST],
  post: FacebookPostLike
): MediaItem | null => {
  const videoUrl = attachment.media?.source ?? attachment.url;
  if (videoUrl === undefined || videoUrl === null || videoUrl === '') {
    return null;
  }

  return {
    type: 'video',
    url: videoUrl,
    thumbnailUrl: attachment.media?.image?.src ?? post.full_picture,
  };
};
const processShareAttachment = (
  attachment: NonNullable<FacebookPostLike['attachments']>['data'][typeof ARRAY_INDEX.FIRST]
): { media?: MediaItem; sharedLink?: string } => {
  const sharedLink = attachment.url ?? attachment.target?.url;
  let media: MediaItem | undefined;

  if (
    attachment.media?.image?.src !== undefined &&
    attachment.media?.image?.src !== null &&
    attachment.media.image.src !== ''
  ) {
    media = {
      type: 'image',
      url: attachment.media.image.src,
      thumbnailUrl: attachment.media.image.src,
    };
  }

  return { media, sharedLink };
};
const processAlbumAttachment = (
  attachment: NonNullable<FacebookPostLike['attachments']>['data'][typeof ARRAY_INDEX.FIRST]
): MediaItem[] => {
  const subattachments = attachment.subattachments?.data;

  if (subattachments === undefined || subattachments === null) {
    return [];
  }

  return subattachments
    .map((sub) => {
      const subType = sub.type?.toLowerCase() ?? '';
      const isSubVideo = subType.includes('video');
      const url = isSubVideo ? (sub.media?.source ?? sub.url) : sub.media?.image?.src;

      if (url === undefined || url === null) {
        return null;
      }

      return {
        type: isSubVideo ? ('video' as const) : ('image' as const),
        url,
        thumbnailUrl: sub.media?.image?.src ?? url,
      } as MediaItem;
    })
    .filter((item): item is MediaItem => item !== null);
};
const processPhotoAttachment = (
  attachment: NonNullable<FacebookPostLike['attachments']>['data'][typeof ARRAY_INDEX.FIRST]
): MediaItem | null => {
  const imageSrc = attachment.media?.image?.src;
  if (imageSrc === undefined || imageSrc === null) {
    return null;
  }

  return {
    type: 'image',
    url: imageSrc,
    thumbnailUrl: imageSrc,
  };
};
const addFallbackImage = (media: MediaItem[], post: FacebookPostLike): void => {
  if (
    media.length === ARRAY_LENGTH.EMPTY &&
    post.full_picture !== undefined &&
    post.full_picture !== null &&
    post.full_picture !== ''
  ) {
    media.push({
      type: 'image',
      url: post.full_picture,
      thumbnailUrl: post.full_picture,
    });
  }
};
const hasDirectVideoSource = (post: FacebookPostLike): boolean => {
  return Boolean(post.source);
};
const processDirectVideoSource = (post: FacebookPostLike): MediaItem[] => {
  return [
    {
      type: 'video' as const,
      url: post.source!,
      thumbnailUrl: (post as { picture?: string }).picture ?? post.full_picture,
    },
  ];
};
const getAttachmentType = (
  attachment: NonNullable<FacebookPostLike['attachments']>['data'][typeof ARRAY_INDEX.FIRST]
): string => {
  return attachment.type?.toLowerCase() ?? '';
};
const processShareResult = (
  shareResult: { media?: MediaItem; sharedLink?: string },
  result: { media: MediaItem[]; sharedLink?: string }
): void => {
  if (shareResult.media !== undefined && shareResult.media !== null) {
    result.media.push(shareResult.media);
  }
  if (shareResult.sharedLink !== undefined && shareResult.sharedLink !== '') {
    result.sharedLink = shareResult.sharedLink;
  }
};
const processVideoResult = (
  videoItem: MediaItem | null,
  result: { media: MediaItem[]; sharedLink?: string }
): void => {
  if (videoItem !== null) {
    result.media.push(videoItem);
  }
};
const processPhotoResult = (
  photoItem: MediaItem | null,
  result: { media: MediaItem[]; sharedLink?: string }
): void => {
  if (photoItem !== null) {
    result.media.push(photoItem);
  }
};
const processSingleAttachment = (
  attachment: NonNullable<FacebookPostLike['attachments']>['data'][typeof ARRAY_INDEX.FIRST],
  post: FacebookPostLike
): { media: MediaItem[]; sharedLink?: string } => {
  const attachType = getAttachmentType(attachment);
  const result: { media: MediaItem[]; sharedLink?: string } = { media: [] };

  if (attachType === 'share') {
    const shareResult = processShareAttachment(attachment);
    processShareResult(shareResult, result);
  } else if (isVideoAttachment(attachType)) {
    const videoItem = processVideoAttachment(attachment, post);
    processVideoResult(videoItem, result);
  } else if (attachType === 'album') {
    result.media.push(...processAlbumAttachment(attachment));
  } else if (attachType === 'photo') {
    const photoItem = processPhotoAttachment(attachment);
    processPhotoResult(photoItem, result);
  }

  return result;
};
const isVideoAttachment = (attachType: string): boolean => {
  return (attachType.includes('video') || attachType === 'video_inline') && attachType.length > 0;
};
const processAttachments = (
  post: FacebookPostLike
): { media: MediaItem[]; sharedLink?: string } => {
  const attachments = post.attachments?.data ?? [];
  const result: { media: MediaItem[]; sharedLink?: string } = { media: [] };

  return attachments.reduce((acc, attachment) => {
    const attachmentResult = processSingleAttachment(attachment, post);
    acc.media.push(...attachmentResult.media);
    if (
      attachmentResult.sharedLink !== undefined &&
      attachmentResult.sharedLink !== '' &&
      (acc.sharedLink === undefined || acc.sharedLink === '')
    ) {
      acc.sharedLink = attachmentResult.sharedLink;
    }
    return acc;
  }, result);

  return result;
};
export const buildMediaFromFacebookPost = (
  post: FacebookPostLike
): { media: MediaItem[]; sharedLink?: string } => {
  if (hasDirectVideoSource(post)) {
    return { media: processDirectVideoSource(post) };
  }
  const result = processAttachments(post);
  addFallbackImage(result.media, post);

  return result;
};
const processInstagramCarousel = (
  children: NonNullable<InstagramMedia['children']>['data']
): MediaItem[] => {
  return children
    .filter((child) => child.media_url)
    .map((child) => ({
      type: child.media_type === 'VIDEO' ? ('video' as const) : ('image' as const),
      url: child.media_url!,
      thumbnailUrl: child.thumbnail_url ?? child.media_url!,
    }));
};
const processInstagramVideo = (post: InstagramMedia): MediaItem[] => {
  if (post.media_url === undefined || post.media_url === null) {
    return [];
  }

  return [
    {
      type: 'video',
      url: post.media_url,
      thumbnailUrl: post.thumbnail_url ?? post.cover_url ?? post.media_url,
    },
  ];
};
const processInstagramImage = (post: InstagramMedia): MediaItem[] => {
  if (post.media_url === undefined || post.media_url === null || post.media_url === '') {
    return [];
  }

  return [
    {
      type: 'image',
      url: post.media_url,
      thumbnailUrl: post.media_url,
    },
  ];
};
export const buildMediaFromInstagramPost = (post: InstagramMedia): MediaItem[] => {
  const mediaType = post.media_type?.toUpperCase() ?? '';
  const children = post.children?.data;

  if (
    mediaType === 'CAROUSEL_ALBUM' &&
    children !== undefined &&
    children !== null &&
    children.length > 0
  ) {
    return processInstagramCarousel(children);
  }

  if (mediaType === 'VIDEO') {
    return processInstagramVideo(post);
  }

  if (post.media_url !== undefined && post.media_url !== null && post.media_url !== '') {
    return processInstagramImage(post);
  }

  return [];
};
export const buildMediaFromGooglePost = (post: GooglePost): MediaItem[] => {
  if (post.media === undefined || post.media === null) {
    return [];
  }

  return post.media.map((m) => {
    if (m.mediaFormat === 'VIDEO') {
      return {
        type: 'video' as const,
        url: m.sourceUrl,
        thumbnailUrl: m.thumbnailUrl,
      };
    }
    return {
      type: 'image' as const,
      url: m.sourceUrl,
      thumbnailUrl: m.sourceUrl,
    };
  });
};
export const buildMediaFromTikTokPost = (video: TikTokVideo): MediaItem[] => {
  if (video === undefined || video === null) {
    return [];
  }

  const videoUrl = video.share_url ?? video.embed_link;
  if (videoUrl === undefined || videoUrl === null || videoUrl === '') {
    return [];
  }

  return [
    {
      type: 'video' as const,
      url: videoUrl,
      thumbnailUrl: video.cover_image_url ?? videoUrl,
    },
  ];
};
const getStoryUrl = (story: RawStoryData): string | undefined => {
  return story.source ?? story.media_url ?? story.thumbnail_url ?? story.target?.file?.url;
};

const isStoryVideo = (story: RawStoryData, url: string): boolean => {
  const isVideoType = story.media_type === 'VIDEO' || story.media_type === 'video';
  return isVideoType && !isImageUrl(url);
};

export const buildMediaFromStory = (story: RawStoryData): MediaItem[] => {
  const url = getStoryUrl(story);

  if (url === undefined || url === null || url.trim() === '') {
    return [];
  }

  const isVideo = isStoryVideo(story, url);

  return [
    {
      type: isVideo ? ('video' as const) : ('image' as const),
      url,
      thumbnailUrl: story.thumbnail_url ?? (isVideo ? undefined : url),
    },
  ];
};
export const determineMediaType = (
  media: MediaItem[],
  options?: { hasSharedLink?: boolean; isReel?: boolean }
): InternalMediaType => {
  if (options?.isReel === true) {
    return 'video';
  }
  if (options?.hasSharedLink === true) {
    return 'link';
  }
  if (media.length > ARRAY_LENGTH.SINGLE) {
    return 'carousel';
  }
  if (media.length === ARRAY_LENGTH.SINGLE) {
    return media[0].type;
  }
  return 'text';
};
export const isValidMediaUrl = (url: string): boolean => {
  if (url === undefined || url === null || url.trim() === '') {
    return false;
  }
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};
