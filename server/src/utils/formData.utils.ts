export function parseFormDataJson<T>(value: unknown, defaultValue: T): T {
  if (value === undefined || value === null) {
    return defaultValue;
  }

  if (typeof value === 'string') {
    try {
      return JSON.parse(value) as T;
    } catch {
      return defaultValue;
    }
  }
  return value as T;
}
export function parseFormDataArray<T>(value: unknown): T[] {
  if (value === null || value === undefined) {
    return [];
  }

  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [value as T];
    }
  }

  return [value as T];
}
export function parseFormDataBoolean(value: unknown): boolean | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (typeof value === 'boolean') {
    return value;
  }
  if (value === 'true') {
    return true;
  }
  if (value === 'false') {
    return false;
  }
  return undefined;
}
export interface ParsedPostFormData {
  message?: string;
  mediaUrls: string[];
  mediaItems: FormDataMediaItem[];
  socialAccountIds: string[];
  scheduleTime?: string;
  link?: string;
  platformSpecific?: Record<string, unknown>;
  isReel?: boolean;
  reelTitle?: string;
  thumbnailUrl?: string;
}

export interface FormDataMediaItem {
  type: 'file' | 'url';
  index?: number;
  url?: string;
  editMetadata?: Record<string, unknown>;
}
export function parsePostFormData(body: Record<string, unknown>): ParsedPostFormData {
  return {
    message: body.message as string | undefined,
    mediaUrls: parseFormDataArray<string>(body.mediaUrls),
    mediaItems: parseFormDataArray<FormDataMediaItem>(body.mediaItems),
    socialAccountIds: parseFormDataArray<string>(body.socialAccountIds),
    scheduleTime: body.scheduleTime as string | undefined,
    link: body.link as string | undefined,
    platformSpecific: parseFormDataJson<Record<string, unknown> | undefined>(
      body.platformSpecific,
      undefined
    ),
    isReel: parseFormDataBoolean(body.isReel),
    reelTitle: body.reelTitle as string | undefined,
    thumbnailUrl: body.thumbnailUrl as string | undefined,
  };
}
