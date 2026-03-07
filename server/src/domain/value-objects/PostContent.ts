import { ValidationError } from '../errors';

const MAX_CONTENT_LENGTH = 10000;

class PostContent {
  private constructor(
    public readonly text: string,
    public readonly link: string | null
  ) { }

  public static create = (text: string | null | undefined, link: string | null = null): PostContent => {
    const trimmedText = (text ? String(text) : '').trim();
    if (trimmedText.length > MAX_CONTENT_LENGTH) {
      throw new ValidationError(
        {
          requestId: '',
          businessId: '',
          platform: 'system',
          action: 'validate_content_length',
          metadata: { contentLength: trimmedText.length, maxLength: MAX_CONTENT_LENGTH },
        },
        `Content exceeds maximum length of ${MAX_CONTENT_LENGTH} characters`
      );
    }
    return new PostContent(trimmedText, link ? link.trim() : null);
  };

  public static empty = (): PostContent => new PostContent('', null);

  public hasLink = (): boolean => this.link !== null;
  public isEmpty = (): boolean => this.text.length === 0 && this.link === null;
  public length = (): number => this.text.length;
}

export { PostContent };
