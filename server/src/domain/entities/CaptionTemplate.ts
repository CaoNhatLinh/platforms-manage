import { IdGenerator } from '../services/IdGenerator';

const PREVIEW_MAX_LENGTH = 100;

interface CaptionTemplateId {
  readonly value: string;
}

interface CaptionTemplateProps {
  id: CaptionTemplateId;
  userId: string;
  name: string;
  content: string;
  hashtags: string[];
  category: string | null;
  tags: string[];
  usageCount: number;
  isFavorite: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastUsedAt: Date | null;
}

class CaptionTemplate {
  private constructor(private readonly props: CaptionTemplateProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get name() { return this.props.name; }
  get content() { return this.props.content; }
  get hashtags() { return this.props.hashtags; }
  get category() { return this.props.category; }
  get tags() { return this.props.tags; }
  get usageCount() { return this.props.usageCount; }
  get isFavorite() { return this.props.isFavorite; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }
  get lastUsedAt() { return this.props.lastUsedAt; }

  get fullCaption(): string {
    if (this.props.hashtags.length === 0) return this.props.content;
    const hashtagsStr = this.props.hashtags.map(h => (h.startsWith('#') ? h : `#${h}`)).join(' ');
    return `${this.props.content}\n\n${hashtagsStr}`;
  }

  get preview(): string {
    return this.props.content.length <= PREVIEW_MAX_LENGTH
      ? this.props.content
      : `${this.props.content.substring(0, PREVIEW_MAX_LENGTH)}...`;
  }

  public static create = (props: Partial<CaptionTemplateProps> & Pick<CaptionTemplateProps, 'userId' | 'name' | 'content'>): CaptionTemplate => {
    const now = new Date();
    return new CaptionTemplate({
      id: { value: IdGenerator.generateCaptionTemplateId() },
      userId: props.userId,
      name: props.name,
      content: props.content,
      hashtags: props.hashtags || [],
      category: props.category || null,
      tags: props.tags || [],
      usageCount: props.usageCount || 0,
      isFavorite: props.isFavorite || false,
      createdAt: props.createdAt || now,
      updatedAt: props.updatedAt || now,
      lastUsedAt: props.lastUsedAt || null,
    });
  };

  public static fromPersistence = (id: string, props: Omit<CaptionTemplateProps, 'id'>): CaptionTemplate =>
    new CaptionTemplate({ id: { value: id }, ...props });

  private copyWith = (updates: Partial<CaptionTemplateProps>): CaptionTemplate =>
    new CaptionTemplate({ ...this.props, ...updates, updatedAt: new Date() });

  public updateContent = (name: string, content: string, hashtags: string[]): CaptionTemplate =>
    this.copyWith({ name, content, hashtags });

  public updateOrganization = (category: string | null, tags: string[]): CaptionTemplate =>
    this.copyWith({ category, tags });

  public toggleFavorite = (): CaptionTemplate =>
    this.copyWith({ isFavorite: !this.props.isFavorite });

  public recordUsage = (): CaptionTemplate =>
    this.copyWith({ usageCount: this.props.usageCount + 1, lastUsedAt: new Date() });
}

export {
  CaptionTemplate,
  CaptionTemplateId,
  CaptionTemplateProps,
};
