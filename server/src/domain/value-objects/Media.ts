import { ValidationError } from '../errors';

enum MediaType {
  CAROUSEL = 'CAROUSEL',
  IMAGE = 'IMAGE',
  VIDEO = 'VIDEO',
}

class Media {
  private constructor(
    public readonly url: string,
    public readonly type: MediaType,
    public readonly mimeType = '',
    public readonly thumbnail?: string,
    public readonly metadata: Record<string, unknown> = {},
    public readonly originalUrl?: string
  ) { }

  public static create = (
    url: string,
    type: MediaType,
    mimeType = '',
    thumbnail?: string,
    metadata: Record<string, unknown> = {},
    originalUrl?: string
  ): Media => {
    if (!url || url.trim().length === 0) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: '',
          platform: 'system',
          action: 'validate_media_url',
          metadata: { type, mimeType },
        },
        'Media URL cannot be empty'
      );
    }
    return new Media(url, type, mimeType, thumbnail, metadata, originalUrl);
  };

  public hasOriginal = (): boolean => !!this.originalUrl;
  public isCarousel = (): boolean => this.type === MediaType.CAROUSEL;
  public isImage = (): boolean => this.type === MediaType.IMAGE;
  public isVideo = (): boolean => this.type === MediaType.VIDEO;
}

export { Media, MediaType };
