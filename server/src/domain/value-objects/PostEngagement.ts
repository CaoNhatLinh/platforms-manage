const DEFAULT_METRIC = 0;

interface PostEngagementProps {
  clicks?: number;
  comments: number;
  impressions?: number;
  likes: number;
  reach?: number;
  saves?: number;
  shares: number;
  views: number;
}

class PostEngagement {
  public readonly clicks: number;
  public readonly comments: number;
  public readonly impressions: number;
  public readonly likes: number;
  public readonly reach: number;
  public readonly saves: number;
  public readonly shares: number;
  public readonly views: number;

  private constructor(props: PostEngagementProps) {
    this.clicks = props.clicks ?? DEFAULT_METRIC;
    this.comments = props.comments ?? DEFAULT_METRIC;
    this.impressions = props.impressions ?? DEFAULT_METRIC;
    this.likes = props.likes ?? DEFAULT_METRIC;
    this.reach = props.reach ?? DEFAULT_METRIC;
    this.saves = props.saves ?? DEFAULT_METRIC;
    this.shares = props.shares ?? DEFAULT_METRIC;
    this.views = props.views ?? DEFAULT_METRIC;
  }

  public static create = (props: Partial<PostEngagementProps>): PostEngagement =>
    new PostEngagement({
      comments: props.comments ?? DEFAULT_METRIC,
      likes: props.likes ?? DEFAULT_METRIC,
      shares: props.shares ?? DEFAULT_METRIC,
      views: props.views ?? DEFAULT_METRIC,
      clicks: props.clicks,
      impressions: props.impressions,
      reach: props.reach,
      saves: props.saves,
    });

  public static empty = (): PostEngagement =>
    new PostEngagement({
      comments: DEFAULT_METRIC,
      likes: DEFAULT_METRIC,
      shares: DEFAULT_METRIC,
      views: DEFAULT_METRIC,
    });
}

export { PostEngagement, PostEngagementProps };
