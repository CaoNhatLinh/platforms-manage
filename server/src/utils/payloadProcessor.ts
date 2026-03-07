export interface PlatformData {
  message?: string;
  mediaUrls?: string[];
  link?: string;
}

export interface ProcessedPayload {
  message: string;
  mediaUrls: string[];
  link?: string;
}

export const getDataForPlatform = (
  platform: 'facebook' | 'instagram' | 'google',
  originalData: PlatformData,
  platformSpecific?: Record<string, unknown>
): ProcessedPayload => {
  const baseData = {
    message: originalData.message ?? '',
    mediaUrls: originalData.mediaUrls ?? [],
    link: originalData.link,
  };

  if (
    platformSpecific === undefined ||
    platformSpecific === null ||
    platformSpecific[platform] === undefined
  ) {
    return baseData;
  }
  const specific = platformSpecific[platform] as PlatformData | undefined;

  return {
    message: specific?.message !== undefined ? specific.message : baseData.message,
    mediaUrls: specific?.mediaUrls !== undefined ? specific.mediaUrls : baseData.mediaUrls,
    link: specific?.link !== undefined ? specific.link : baseData.link,
  };
};

export const hasAnyContent = (data: ProcessedPayload): boolean => {
  const hasText =
    data.message !== undefined && data.message !== null && data.message.trim().length > 0;
  const hasMedia =
    data.mediaUrls !== undefined && data.mediaUrls !== null && data.mediaUrls.length > 0;
  const hasLink = data.link !== undefined && data.link !== null && data.link.trim().length > 0;

  return !!(hasLink || hasText || hasMedia);
};
