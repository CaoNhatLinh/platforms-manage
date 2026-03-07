interface TemplateId {
  readonly value: string;
}

type TemplateCategory = 'approve' | 'reject' | 'revision' | 'general';

interface QuickReplyTemplateProps {
  id: TemplateId;
  userId: string | null;
  category: TemplateCategory;
  title: string;
  text: string;
  emoji: string | undefined;
  usageCount: number;
  isSystem: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const DEFAULT_TEMPLATES: Array<{
  category: TemplateCategory;
  title: string;
  text: string;
  emoji?: string;
}> = [
    { category: 'approve', title: 'LGTM', text: 'Looks good to me! ✓', emoji: '✅' },
    { category: 'approve', title: 'Great work', text: 'Great work! Content is ready to publish.', emoji: '🎉' },
    { category: 'approve', title: 'Approved with note', text: 'Approved! Minor suggestion: ', emoji: '👍' },
    { category: 'reject', title: 'Brand guideline', text: 'Does not follow brand guidelines. Please review and resubmit.', emoji: '⚠️' },
    { category: 'reject', title: 'Quality issue', text: 'Content quality does not meet standards. Please improve and resubmit.', emoji: '❌' },
    { category: 'reject', title: 'Inappropriate', text: 'Content is not appropriate for our audience.', emoji: '🚫' },
    { category: 'revision', title: 'Fix typo', text: 'Please fix the typo in the caption.', emoji: '✏️' },
    { category: 'revision', title: 'Change image', text: 'Please use a different image that better represents our brand.', emoji: '🖼️' },
    { category: 'revision', title: 'Update hashtags', text: 'Please update hashtags to include our campaign tags.', emoji: '#️⃣' },
    { category: 'revision', title: 'Shorten caption', text: 'Caption is too long. Please shorten to under 200 characters.', emoji: '📝' },
    { category: 'revision', title: 'Add CTA', text: 'Please add a call-to-action at the end.', emoji: '📣' },
    { category: 'general', title: 'Question', text: 'Can you clarify: ', emoji: '❓' },
    { category: 'general', title: 'On it', text: "I'm reviewing this now.", emoji: '👀' },
    { category: 'general', title: 'Need more time', text: 'I need more time to review this. Will get back to you soon.', emoji: '⏳' },
  ];

class QuickReplyTemplate {
  private constructor(private readonly props: QuickReplyTemplateProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get category() { return this.props.category; }
  get title() { return this.props.title; }
  get text() { return this.props.text; }
  get emoji() { return this.props.emoji; }
  get usageCount() { return this.props.usageCount; }
  get isSystem() { return this.props.isSystem; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }

  public static create = (params: Pick<QuickReplyTemplateProps, 'id' | 'category' | 'title' | 'text'> & Partial<QuickReplyTemplateProps>): QuickReplyTemplate => {
    const now = new Date();
    return new QuickReplyTemplate({
      id: params.id,
      userId: params.userId || null,
      category: params.category,
      title: params.title,
      text: params.text,
      emoji: params.emoji,
      usageCount: params.usageCount || 0,
      isSystem: params.isSystem || false,
      createdAt: params.createdAt || now,
      updatedAt: params.updatedAt || now,
    });
  };

  public static fromPersistence = (props: QuickReplyTemplateProps): QuickReplyTemplate => new QuickReplyTemplate(props);

  public static reconstitute = (props: QuickReplyTemplateProps): QuickReplyTemplate => new QuickReplyTemplate(props);

  private copyWith = (updates: Partial<QuickReplyTemplateProps>): QuickReplyTemplate =>
    new QuickReplyTemplate({ ...this.props, ...updates, updatedAt: new Date() });

  public incrementUsage = (): QuickReplyTemplate =>
    this.copyWith({ usageCount: this.props.usageCount + 1 });
}

export {
  DEFAULT_TEMPLATES,
  QuickReplyTemplate,
  QuickReplyTemplateProps,
  TemplateCategory,
  TemplateId,
};
