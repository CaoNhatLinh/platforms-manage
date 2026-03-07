interface ReadReceiptId {
  readonly value: string;
}

interface UserReadReceiptProps {
  id: ReadReceiptId;
  postId: string;
  userId: string;
  userName: string;
  userAvatar: string | undefined;
  lastReadCommentId: string | null;
  lastReadAt: Date;
  unreadCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface CommentReadSummary {
  commentId: string;
  readers: Array<{
    userId: string;
    userName: string;
    userAvatar?: string;
    readAt: Date;
  }>;
  totalReaders: number;
}

class UserReadReceipt {
  private constructor(private readonly props: UserReadReceiptProps) { }

  get id() { return this.props.id; }
  get postId() { return this.props.postId; }
  get userId() { return this.props.userId; }
  get userName() { return this.props.userName; }
  get userAvatar() { return this.props.userAvatar; }
  get lastReadCommentId() { return this.props.lastReadCommentId; }
  get lastReadAt() { return this.props.lastReadAt; }
  get unreadCount() { return this.props.unreadCount; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }

  public static create = (params: Pick<UserReadReceiptProps, 'id' | 'postId' | 'userId' | 'userName'> & Partial<UserReadReceiptProps>): UserReadReceipt => {
    const now = new Date();
    return new UserReadReceipt({
      id: params.id,
      postId: params.postId,
      userId: params.userId,
      userName: params.userName,
      userAvatar: params.userAvatar,
      lastReadCommentId: params.lastReadCommentId || null,
      lastReadAt: params.lastReadAt || now,
      unreadCount: params.unreadCount || 0,
      createdAt: params.createdAt || now,
      updatedAt: params.updatedAt || now,
    });
  };

  public static fromPersistence = (props: UserReadReceiptProps): UserReadReceipt => new UserReadReceipt(props);

  public static reconstitute = (props: UserReadReceiptProps): UserReadReceipt => new UserReadReceipt(props);

  private copyWith = (updates: Partial<UserReadReceiptProps>): UserReadReceipt =>
    new UserReadReceipt({ ...this.props, ...updates, updatedAt: new Date() });

  public markAsRead = (commentId: string): UserReadReceipt =>
    this.copyWith({ lastReadCommentId: commentId, lastReadAt: new Date(), unreadCount: 0 });

  public incrementUnread = (): UserReadReceipt =>
    this.copyWith({ unreadCount: this.props.unreadCount + 1 });
}

export {
  CommentReadSummary,
  ReadReceiptId,
  UserReadReceipt,
  UserReadReceiptProps,
};
