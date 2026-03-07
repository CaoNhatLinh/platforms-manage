interface MediaTagId {
  value: string;
}

interface MediaTagProps {
  id: MediaTagId;
  userId: string;
  name: string;
  color: string | null;
  usageCount: number;
  createdAt: Date;
  updatedAt: Date;
}

class MediaTag {
  private constructor(private readonly props: MediaTagProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get name() { return this.props.name; }
  get color() { return this.props.color; }
  get usageCount() { return this.props.usageCount; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }

  public static create = (params: Pick<MediaTagProps, 'id' | 'userId' | 'name'> & Partial<MediaTagProps>): MediaTag => {
    const now = new Date();
    return new MediaTag({
      id: params.id,
      userId: params.userId,
      name: params.name.trim(),
      color: params.color || null,
      usageCount: 0,
      createdAt: params.createdAt || now,
      updatedAt: params.updatedAt || now,
    });
  };

  public static fromPersistence = (props: MediaTagProps): MediaTag => new MediaTag(props);

  public static reconstitute = (props: MediaTagProps): MediaTag => new MediaTag(props);

  private copyWith = (updates: Partial<MediaTagProps>): MediaTag =>
    new MediaTag({ ...this.props, ...updates, updatedAt: new Date() });

  public incrementUsage = (): MediaTag =>
    this.copyWith({ usageCount: this.props.usageCount + 1 });

  public decrementUsage = (): MediaTag =>
    this.copyWith({ usageCount: Math.max(0, this.props.usageCount - 1) });

  public update = (params: { name?: string; color?: string | null }): MediaTag =>
    this.copyWith({
      name: params.name?.trim() || this.props.name,
      color: params.color !== undefined ? params.color : this.props.color,
    });
}

export {
  MediaTag,
  MediaTagId,
  MediaTagProps,
};
