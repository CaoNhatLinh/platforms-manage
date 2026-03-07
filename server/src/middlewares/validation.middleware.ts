import { Request, Response, NextFunction } from 'express';

import {
  PLATFORM_LIMITS,
  VALIDATION_MESSAGES,
  isVideoUrl,
} from '../constants/postValidation.constants';

interface ValidationError {
  field: string;
  message: string;
  platform?: string;
}

interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: ValidationError[];
}

interface PostPayload {
  socialAccountIds?: string[];
  platforms?: string[];
  mediaUrls?: string[];
  content?: string;
  isReel?: boolean;
  isStory?: boolean;
  facebookTargets?: string[];
  instagramTargets?: string[];
}
const HTTP_STATUS = {
  BAD_REQUEST: 400,
} as const;
interface RequestWithValidation extends Request {
  validationWarnings?: ValidationError[];
}

const validateFacebookRules = (
  mediaUrls: string[],
  isReel: boolean,
  isStory: boolean,
  errors: ValidationError[]
): void => {
  const videoUrls = mediaUrls.filter((url) => isVideoUrl(url));
  const imageUrls = mediaUrls.filter((url) => !isVideoUrl(url));
  const hasVideos = videoUrls.length > 0;
  const hasImages = imageUrls.length > 0;
  const hasMixedMedia = hasVideos && hasImages;

  if (isReel) {
    if (hasImages && !hasVideos) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.REEL_VIDEO_ONLY,
        platform: 'facebook',
      });
    }
  } else if (isStory) {
    if (mediaUrls.length > 1) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.STORY_SINGLE_MEDIA,
        platform: 'facebook',
      });
    }
  } else {
    if (hasMixedMedia) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.FB_NO_MIXED_MEDIA,
        platform: 'facebook',
      });
    }
    if (imageUrls.length > PLATFORM_LIMITS.facebook.post.maxImages) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.FB_MAX_IMAGES,
        platform: 'facebook',
      });
    }
  }
};

const validateInstagramRules = (
  mediaUrls: string[],
  content: string,
  isReel: boolean,
  isStory: boolean,
  errors: ValidationError[],
  warnings: ValidationError[]
): void => {
  if (isReel) {
    const videoUrls = mediaUrls.filter((url) => isVideoUrl(url));
    const imageUrls = mediaUrls.filter((url) => !isVideoUrl(url));
    const hasImages = imageUrls.length > 0;
    const hasVideos = videoUrls.length > 0;

    if (hasImages && !hasVideos) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.REEL_VIDEO_ONLY,
        platform: 'instagram',
      });
    }
    if (mediaUrls.length === 0) {
      errors.push({
        field: 'mediaUrls',
        message: 'Reel c?n có video',
        platform: 'instagram',
      });
    }
  } else if (isStory) {
    if (mediaUrls.length === 0) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.IG_MEDIA_REQUIRED,
        platform: 'instagram',
      });
    }
    if (mediaUrls.length > 1) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.STORY_SINGLE_MEDIA,
        platform: 'instagram',
      });
    }
  } else {
    if (mediaUrls.length === 0) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.IG_MEDIA_REQUIRED,
        platform: 'instagram',
      });
    }
    if (mediaUrls.length > PLATFORM_LIMITS.instagram.post.maxItems) {
      errors.push({
        field: 'mediaUrls',
        message: VALIDATION_MESSAGES.IG_MAX_IMAGES,
        platform: 'instagram',
      });
    }

    if (content.length > PLATFORM_LIMITS.instagram.post.captionMaxLength) {
      errors.push({
        field: 'content',
        message: VALIDATION_MESSAGES.IG_CAPTION_TOO_LONG,
        platform: 'instagram',
      });
    }

    const hashtagCount = (content.match(/#\w+/g) ?? []).length;
    if (hashtagCount > PLATFORM_LIMITS.instagram.post.maxHashtags) {
      errors.push({
        field: 'content',
        message: VALIDATION_MESSAGES.IG_TOO_MANY_HASHTAGS,
        platform: 'instagram',
      });
    }

    const mentionCount = (content.match(/@\w+/g) ?? []).length;
    if (mentionCount > PLATFORM_LIMITS.instagram.post.maxMentions) {
      warnings.push({
        field: 'content',
        message: VALIDATION_MESSAGES.IG_TOO_MANY_MENTIONS,
        platform: 'instagram',
      });
    }
  }
};

const validatePlatformSelection = (
  facebookTargets: string[],
  instagramTargets: string[],
  platforms: string[],
  socialAccountIds: string[],
  errors: ValidationError[]
): void => {
  const hasFacebook = facebookTargets.length > 0 || platforms.includes('facebook');
  const hasInstagram = instagramTargets.length > 0 || platforms.includes('instagram');

  if (!hasFacebook && !hasInstagram && socialAccountIds.length === 0) {
    errors.push({
      field: 'platforms',
      message: VALIDATION_MESSAGES.NO_PLATFORM_SELECTED,
    });
  }
};

export const validatePublishRules = (req: Request, res: Response, next: NextFunction): void => {
  const result = validatePostPayload(req.body);

  if (!result.valid) {
    res.status(HTTP_STATUS.BAD_REQUEST).json({
      success: false,
      message: 'Validation failed',
      errors: result.errors,
      warnings: result.warnings,
    });
    return;
  }
  (req as RequestWithValidation).validationWarnings = result.warnings;
  next();
};

export const validatePostPayload = (payload: PostPayload): ValidationResult => {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];

  const {
    socialAccountIds = [],
    platforms = [],
    mediaUrls = [],
    content = '',
    isReel = false,
    isStory = false,
    facebookTargets = [],
    instagramTargets = [],
  } = payload;

  const hasFacebook = facebookTargets.length > 0 || platforms.includes('facebook');
  const hasInstagram = instagramTargets.length > 0 || platforms.includes('instagram');
  if (hasFacebook) {
    validateFacebookRules(mediaUrls, isReel, isStory, errors);
  }
  if (hasInstagram) {
    validateInstagramRules(mediaUrls, content, isReel, isStory, errors, warnings);
  }
  validatePlatformSelection(facebookTargets, instagramTargets, platforms, socialAccountIds, errors);

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
};
