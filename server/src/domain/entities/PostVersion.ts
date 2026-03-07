interface VersionId {
  readonly value: string;
}

interface VersionMedia {
  readonly url: string;
  readonly type: 'image' | 'video';
  readonly thumbnailUrl?: string;
}

interface VersionChange {
  field: 'content' | 'media' | 'scheduledTime' | 'accounts' | 'firstComment';
  oldValue: unknown;
  newValue: unknown;
}

interface PostVersionProps {
  id: VersionId;
  postId: string;
  version: number;
  content: string;
  media: VersionMedia[];
  firstComment: string | undefined;
  scheduledTime: Date | null;
  targetAccountIds: string[];
  userId: string;
  userName: string;
  userAvatar: string | undefined;
  changes: VersionChange[];
  createdAt: Date;
}

class PostVersion {
  private constructor(private readonly props: PostVersionProps) { }

  get id() { return this.props.id; }
  get postId() { return this.props.postId; }
  get version() { return this.props.version; }
  get content() { return this.props.content; }
  get media() { return this.props.media; }
  get firstComment() { return this.props.firstComment; }
  get scheduledTime() { return this.props.scheduledTime; }
  get targetAccountIds() { return this.props.targetAccountIds; }
  get userId() { return this.props.userId; }
  get userName() { return this.props.userName; }
  get userAvatar() { return this.props.userAvatar; }
  get changes() { return this.props.changes; }
  get createdAt() { return this.props.createdAt; }

  public static create = (params: Pick<PostVersionProps, 'id' | 'postId' | 'version' | 'content' | 'media' | 'scheduledTime' | 'targetAccountIds' | 'userId' | 'userName'> & Partial<PostVersionProps>): PostVersion =>
    new PostVersion({
      ...params,
      firstComment: params.firstComment,
      userAvatar: params.userAvatar,
      changes: params.changes || [],
      createdAt: params.createdAt || new Date(),
    });

  public static fromPersistence = (props: PostVersionProps): PostVersion => new PostVersion(props);

  public static reconstitute = (props: PostVersionProps): PostVersion => new PostVersion(props);

  public static compareVersions = (prev: PostVersion, curr: PostVersion): VersionChange[] => {
    const changes: VersionChange[] = [];

    if (prev.content !== curr.content) {
      changes.push({ field: 'content', oldValue: prev.content, newValue: curr.content });
    }

    if (JSON.stringify(prev.media) !== JSON.stringify(curr.media)) {
      changes.push({ field: 'media', oldValue: prev.media, newValue: curr.media });
    }

    if (prev.firstComment !== curr.firstComment) {
      changes.push({ field: 'firstComment', oldValue: prev.firstComment, newValue: curr.firstComment });
    }

    if (prev.scheduledTime?.getTime() !== curr.scheduledTime?.getTime()) {
      changes.push({ field: 'scheduledTime', oldValue: prev.scheduledTime, newValue: curr.scheduledTime });
    }

    if (JSON.stringify(prev.targetAccountIds) !== JSON.stringify(curr.targetAccountIds)) {
      changes.push({ field: 'accounts', oldValue: prev.targetAccountIds, newValue: curr.targetAccountIds });
    }

    return changes;
  };
}

export {
  PostVersion,
  PostVersionProps,
  VersionChange,
  VersionId,
  VersionMedia,
};
