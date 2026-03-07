import { Media } from '../value-objects/Media';
import { OriginalPayload } from '../value-objects/OriginalPayload';

enum StoryState {
  ACTIVE = 'ACTIVE',
  ARCHIVED = 'ARCHIVED',
  EXPIRED = 'EXPIRED',
}

interface StoryId {
  readonly value: string;
}

type StoryStatus = 'scheduled' | 'failed' | 'published';

interface StoryProps {
  id: StoryId;
  media: Media;
  url: string;
  viewersCount: number;
  createdAt: Date;
  expiresAt: Date;
  status: StoryState;
}

interface ScheduledStory {
  readonly id: string;
  readonly userId: string;
  readonly mediaUrls: string[];
  readonly thumbnailUrl?: string;
  readonly socialAccountIds: string[];
  readonly facebookTargets?: string[];
  readonly instagramTargets?: string[];
  readonly status: StoryStatus;
  readonly scheduledTime: Date;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly originalPayload?: OriginalPayload;
}

class Story {
  constructor(private readonly props: StoryProps) { }

  get id() { return this.props.id; }
  get media() { return this.props.media; }
  get url() { return this.props.url; }
  get viewersCount() { return this.props.viewersCount; }
  get createdAt() { return this.props.createdAt; }
  get expiresAt() { return this.props.expiresAt; }
  get status() { return this.props.status; }

  public isExpired = (): boolean => new Date() > this.props.expiresAt;
}

export {
  ScheduledStory,
  Story,
  StoryId,
  StoryProps,
  StoryState,
  StoryStatus,
};
