import { MediaEditData, PlatformSpecificOptions } from '../entities/BulkContent';

type ContentType = 'post' | 'reel' | 'story';
type MediaFileType = 'image' | 'video';

interface OriginalPayloadMedia {
  url: string;
  type: MediaFileType;
  thumbnail?: string;
}

interface OriginalPayloadOverride {
  accountId?: string;
  content?: string;
  editData?: MediaEditData;
  media?: OriginalPayloadMedia[];
  mediaEditData?: { index: number; editData: MediaEditData }[];
  mediaIndices?: number[];
  options?: PlatformSpecificOptions;
  platform: string;
  providerId?: string;
  scheduledTime?: Date | string;
  title?: string;
}

interface OriginalPayload {
  type: ContentType;
  platformOptions?: PlatformSpecificOptions;
  platformOverrides?: OriginalPayloadOverride[];
  media?: OriginalPayloadMedia[];
  clientId?: string;
  createdAt: Date;
}

export { ContentType, MediaFileType, OriginalPayload, OriginalPayloadMedia, OriginalPayloadOverride };
