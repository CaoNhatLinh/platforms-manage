import { IdGenerator } from '../services/IdGenerator';

const ASPECT_RATIO_SQUARE_TOLERANCE = 0.1;
const BYTES_PER_KB = 1024;
const BYTES_PER_MB = 1024 * 1024;
const SECONDS_PER_MINUTE = 60;

interface MediaAssetId {
  readonly value: string;
}

type MediaAssetType = 'image' | 'video' | 'gif';

interface MediaDimensions {
  readonly width: number;
  readonly height: number;
}

interface MediaMetadata {
  readonly fileName: string;
  readonly fileSize: number;
  readonly mimeType: string;
  readonly dimensions?: MediaDimensions;
  readonly duration?: number;
  readonly aspectRatio?: string;
}

interface MediaUsageRecord {
  readonly postId: string;
  readonly postType: 'post' | 'reel' | 'story';
  readonly platform: string;
  readonly usedAt: Date;
  readonly caption?: string;
}

interface MediaAssetProps {
  id: MediaAssetId;
  userId: string;
  type: MediaAssetType;
  url: string;
  thumbnailUrl: string | null;
  metadata: MediaMetadata;
  publicId: string | null;
  caption: string | null;
  hashtags: string[];
  tagIds: string[];
  folderId: string | null;
  usageHistory: MediaUsageRecord[];
  createdAt: Date;
  updatedAt: Date;
  uploadedBy: string | null;
  isArchived: boolean;
}

class MediaAsset {
  private constructor(private readonly props: MediaAssetProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get type() { return this.props.type; }
  get url() { return this.props.url; }
  get thumbnailUrl() { return this.props.thumbnailUrl; }
  get metadata() { return this.props.metadata; }
  get publicId() { return this.props.publicId; }
  get caption() { return this.props.caption; }
  get hashtags() { return this.props.hashtags; }
  get tagIds() { return this.props.tagIds; }
  get folderId() { return this.props.folderId; }
  get usageHistory() { return this.props.usageHistory; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }
  get uploadedBy() { return this.props.uploadedBy; }
  get isArchived() { return this.props.isArchived; }

  get usageCount(): number {
    return this.props.usageHistory.length;
  }

  get isVideo(): boolean {
    return this.props.type === 'video';
  }

  get isImage(): boolean {
    return this.props.type === 'image' || this.props.type === 'gif';
  }

  get aspectRatioType(): 'portrait' | 'landscape' | 'square' | 'unknown' {
    if (!this.props.metadata.dimensions) return 'unknown';
    const { width, height } = this.props.metadata.dimensions;
    const ratio = width / height;
    if (Math.abs(ratio - 1) < ASPECT_RATIO_SQUARE_TOLERANCE) return 'square';
    return ratio > 1 ? 'landscape' : 'portrait';
  }

  get fileSizeFormatted(): string {
    const bytes = this.props.metadata.fileSize;
    if (bytes < BYTES_PER_KB) return `${bytes} B`;
    if (bytes < BYTES_PER_MB) return `${(bytes / BYTES_PER_KB).toFixed(1)} KB`;
    return `${(bytes / BYTES_PER_MB).toFixed(1)} MB`;
  }

  get durationFormatted(): string | null {
    if (!this.props.metadata.duration) return null;
    const minutes = Math.floor(this.props.metadata.duration / SECONDS_PER_MINUTE);
    const seconds = Math.round(this.props.metadata.duration % SECONDS_PER_MINUTE);
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }

  public static create = (params: Pick<MediaAssetProps, 'userId' | 'type' | 'url' | 'metadata'> & Partial<MediaAssetProps>): MediaAsset => {
    const now = new Date();
    return new MediaAsset({
      id: params.id || { value: IdGenerator.generateMediaAssetId() },
      userId: params.userId,
      type: params.type,
      url: params.url,
      thumbnailUrl: params.thumbnailUrl || null,
      metadata: params.metadata,
      publicId: params.publicId || null,
      caption: params.caption || null,
      hashtags: params.hashtags || [],
      tagIds: params.tagIds || [],
      folderId: params.folderId || null,
      usageHistory: params.usageHistory || [],
      createdAt: params.createdAt || now,
      updatedAt: params.updatedAt || now,
      uploadedBy: params.uploadedBy || null,
      isArchived: params.isArchived || false,
    });
  };

  public static fromPersistence = (props: MediaAssetProps): MediaAsset => new MediaAsset(props);

  public static reconstitute = (props: MediaAssetProps): MediaAsset => new MediaAsset(props);

  private copyWith = (updates: Partial<MediaAssetProps>): MediaAsset =>
    new MediaAsset({ ...this.props, ...updates, updatedAt: new Date() });

  public updateContent = (caption: string | null, hashtags: string[]): MediaAsset =>
    this.copyWith({ caption, hashtags });

  public updateOrganization = (tagIds: string[], folderId: string | null): MediaAsset =>
    this.copyWith({ tagIds, folderId });

  public moveToFolder = (folderId: string | null): MediaAsset =>
    this.copyWith({ folderId });

  public recordUsage = (usage: MediaUsageRecord): MediaAsset =>
    this.copyWith({ usageHistory: [...this.props.usageHistory, usage] });

  public archive = (): MediaAsset =>
    this.copyWith({ isArchived: true });

  public restore = (): MediaAsset =>
    this.copyWith({ isArchived: false });
}

export {
  MediaAsset,
  MediaAssetId,
  MediaAssetProps,
  MediaAssetType,
  MediaDimensions,
  MediaMetadata,
  MediaUsageRecord,
};
