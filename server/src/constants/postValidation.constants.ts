export const PLATFORM_LIMITS = {
  facebook: {
    post: {
      maxImages: 10,
      maxImageSize: 8 * 1024 * 1024,
      maxVideoSize: 2.3 * 1024 * 1024 * 1024,
      maxVideoDuration: 20 * 60,
      allowMixedMedia: false,
      mediaRequired: false,
      captionMaxLength: 63206,
      supportedImageFormats: ['image/jpeg', 'image/png', 'image/gif'],
      supportedVideoFormats: ['video/mp4', 'video/quicktime', 'video/mov'],
      minImageWidth: 320,
      maxImageWidth: 1440,
    },
    reel: {
      mediaType: 'video',

      maxFileSize: 1 * 1024 * 1024 * 1024,

      supportedFormats: ['video/mp4', 'video/quicktime'],
    },
    story: {
      maxImageSize: 8 * 1024 * 1024,
      maxVideoSize: 1 * 1024 * 1024 * 1024,
      maxVideoDuration: 60,
      singleMediaOnly: true,
      recommendedAspectRatio: '9:16',
      supportedImageFormats: ['image/jpeg', 'image/png'],
      supportedVideoFormats: ['video/mp4', 'video/quicktime'],
    },
  },

  instagram: {
    post: {
      maxItems: 10,
      maxImageSize: 8 * 1024 * 1024,
      maxVideoSize: 100 * 1024 * 1024,
      minVideoDuration: 3,
      maxVideoDuration: 60,
      allowMixedMedia: true,
      mediaRequired: true,
      captionMaxLength: 2200,
      maxHashtags: 30,
      maxMentions: 20,
      supportedImageFormats: ['image/jpeg', 'image/png'],
      supportedVideoFormats: ['video/mp4', 'video/quicktime'],
    },
    reel: {
      mediaType: 'video',

      maxFileSize: 100 * 1024 * 1024,

      supportedFormats: ['video/mp4', 'video/quicktime'],
      maxWidth: 1920,
    },
    story: {
      maxImageSize: 8 * 1024 * 1024,
      maxVideoSize: 100 * 1024 * 1024,
      maxVideoDuration: 60,
      singleMediaOnly: true,
      requiredAspectRatio: '9:16',
      supportedImageFormats: ['image/jpeg', 'image/png'],
      supportedVideoFormats: ['video/mp4', 'video/quicktime'],
    },
  },

  tiktok: {
    post: {
      maxItems: 35,
      maxVideoSize: 4 * 1024 * 1024 * 1024,
      maxVideoDuration: 600,
      allowMixedMedia: true,
      mediaRequired: true, // TikTok explicitly requires media
      captionMaxLength: 2200,
      supportedImageFormats: ['image/jpeg', 'image/png', 'image/webp'],
      supportedVideoFormats: ['video/mp4', 'video/webm', 'video/quicktime'],
    }
  },

  google: {
    post: {
      maxItems: 10,
      maxImageSize: 5 * 1024 * 1024,
      maxVideoSize: 100 * 1024 * 1024,
      allowMixedMedia: true,
      mediaRequired: false,
      captionMaxLength: 1500,
      supportedImageFormats: ['image/jpeg', 'image/png'],
      supportedVideoFormats: ['video/mp4']
    }
  }
};

export const VALIDATION_MESSAGES = {
  NO_PLATFORM_SELECTED: 'Please select at least 1 platform to post.',
  NO_CONTENT: 'Please enter content or add media.',

  FB_NO_MIXED_MEDIA: 'Facebook does not support mixing photos and videos in the same post.',
  FB_MAX_IMAGES: 'Facebook allows a maximum of 10 images per post.',
  FB_IMAGE_TOO_LARGE: "Image exceeds Facebook's 8MB limit.",
  FB_VIDEO_TOO_LARGE: "Video exceeds Facebook's 2.3GB limit.",
  FB_VIDEO_TOO_LONG: "Video exceeds 20 minutes - Facebook's limit.",

  IG_MEDIA_REQUIRED: 'Instagram requires at least 1 photo or video to post.',
  IG_MAX_IMAGES: 'Instagram allows a maximum of 10 items in a carousel.',
  IG_IMAGE_TOO_LARGE: "Image exceeds Instagram's 8MB limit.",
  IG_VIDEO_TOO_LARGE: "Video exceeds Instagram's 100MB limit.",
  IG_VIDEO_TOO_SHORT: 'Video must be at least 3 seconds for Instagram.',
  IG_VIDEO_TOO_LONG: "Video exceeds 60 seconds - Instagram's limit.",
  IG_CAPTION_TOO_LONG: "Caption exceeds 2,200 characters - Instagram's limit.",
  IG_TOO_MANY_HASHTAGS: "Exceeds 30 hashtags - Instagram's limit.",
  IG_TOO_MANY_MENTIONS: "Exceeds 20 mentions - Instagram's limit.",
  IG_BAD_ASPECT_RATIO: 'Image aspect ratio not suitable for Instagram (recommended 4:5 to 1.91:1).',

  REEL_VIDEO_ONLY: 'Reels only accept videos, not images.',

  STORY_SINGLE_MEDIA: 'Story only accepts 1 photo or 1 video.',
  STORY_VIDEO_TOO_LONG: 'Story video cannot exceed 60 seconds.',
  STORY_BAD_ASPECT_RATIO: 'Story should have 9:16 (vertical) aspect ratio for best display.',
};
// Để giữ backward compatibility với các file đang import từ đây
export { isVideoUrl } from '../utils/mediaUtils';

export const isVideoMimeType = (mimeType: string): boolean => {
  return mimeType?.startsWith('video/') || false;
};

export const isImageMimeType = (mimeType: string): boolean => {
  return mimeType?.startsWith('image/') || false;
};
