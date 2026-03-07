const ALLOWED_EMOJIS = ['👍', '❤️', '😄', '😮', '😢', '🎉', '🔥', '👏'] as const;

type EmojiType = typeof ALLOWED_EMOJIS[number];

interface ReactionId {
  readonly value: string;
}

interface ReactionSummary {
  emoji: EmojiType;
  count: number;
  users: Array<{
    userId: string;
    userName: string;
    userAvatar?: string;
  }>;
  hasReacted: boolean;
}

interface CommentReactionProps {
  id: ReactionId;
  commentId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  emoji: EmojiType;
  createdAt: Date;
}

class CommentReaction {
  private constructor(private readonly props: CommentReactionProps) { }

  get id() { return this.props.id; }
  get commentId() { return this.props.commentId; }
  get userId() { return this.props.userId; }
  get userName() { return this.props.userName; }
  get userAvatar() { return this.props.userAvatar; }
  get emoji() { return this.props.emoji; }
  get createdAt() { return this.props.createdAt; }

  public static create = (params: Pick<CommentReactionProps, 'id' | 'commentId' | 'userId' | 'userName' | 'emoji'> & Partial<CommentReactionProps>): CommentReaction => {
    if (!ALLOWED_EMOJIS.includes(params.emoji)) {
      throw new Error(`Invalid emoji: ${params.emoji}`);
    }

    return new CommentReaction({
      ...params,
      createdAt: params.createdAt || new Date(),
    });
  };

  public static reconstitute = (props: CommentReactionProps): CommentReaction => new CommentReaction(props);
}

export {
  ALLOWED_EMOJIS,
  CommentReaction,
  CommentReactionProps,
  EmojiType,
  ReactionId,
  ReactionSummary,
};
