import { IdGenerator } from '../services/IdGenerator';
import { ValidationError } from '../errors';

enum GroupStatus {
  ACTIVE = 'active',
  PAUSED = 'paused',
  PARTIAL = 'partial',
  COMPLETED = 'completed',
  ARCHIVED = 'archived',
}

type ScheduleTimeStatus = 'pending' | 'published' | 'failed' | 'cancelled';

interface ScheduleTimeEntry {
  time: Date;
  status: ScheduleTimeStatus;
  publishedAt?: Date;
  platformPostId?: string;
  accountPostIds?: Record<string, string>;
}

interface ScheduleGroupId {
  readonly value: string;
}

interface ScheduleGroupProps {
  id: ScheduleGroupId;
  userId: string;
  platform: string;
  status: GroupStatus;
  content: string;
  title: string | undefined;
  mediaUrls: string[];
  scheduleTimes: ScheduleTimeEntry[];
  timezone: string;
  accountIds: string[];
  version: number;
  firstComment: string | undefined;
  platformOptions: Record<string, unknown> | undefined;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  deletedBy: string | null;
}

const TIME_MATCH_THRESHOLD_MS = 60000;

const GROUP_CONSTRAINTS = {
  MAX_SCHEDULE_TIMES: 50,
  MAX_ACCOUNTS_PER_GROUP: 20,
  MAX_POSTS_PER_GROUP: 1000,
  RECOVERY_WINDOW_HOURS: 24,
  HARD_DELETE_DAYS: 30,
} as const;

interface CreateScheduleGroupParams {
  id?: ScheduleGroupId;
  userId: string;
  platform: string;
  content: string;
  title?: string;
  mediaUrls?: string[];
  scheduleTimes: Date[];
  timezone: string;
  accountIds: string[];
  firstComment?: string;
  platformOptions?: Record<string, unknown>;
}

class ScheduleGroup {
  private constructor(private readonly props: ScheduleGroupProps) { }

  get id() { return this.props.id; }
  get userId() { return this.props.userId; }
  get platform() { return this.props.platform; }
  get status() { return this.props.status; }
  get content() { return this.props.content; }
  get title() { return this.props.title; }
  get mediaUrls() { return this.props.mediaUrls; }
  get scheduleTimes() { return this.props.scheduleTimes; }
  get timezone() { return this.props.timezone; }
  get accountIds() { return this.props.accountIds; }
  get version() { return this.props.version; }
  get firstComment() { return this.props.firstComment; }
  get platformOptions() { return this.props.platformOptions; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }
  get deletedAt() { return this.props.deletedAt; }
  get deletedBy() { return this.props.deletedBy; }

  public static create = (params: CreateScheduleGroupParams): ScheduleGroup => {
    validateCreate(params);
    const now = new Date();
    return new ScheduleGroup({
      id: params.id || { value: IdGenerator.generateGroupId() },
      userId: params.userId,
      platform: params.platform,
      status: GroupStatus.ACTIVE,
      content: params.content,
      title: params.title,
      mediaUrls: params.mediaUrls || [],
      scheduleTimes: params.scheduleTimes.map(time => ({ time, status: 'pending' as ScheduleTimeStatus })),
      timezone: params.timezone,
      accountIds: params.accountIds,
      version: 1,
      firstComment: params.firstComment,
      platformOptions: params.platformOptions,
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
      deletedBy: null,
    });
  };

  public static fromPersistence = (props: ScheduleGroupProps): ScheduleGroup => new ScheduleGroup(props);

  public static reconstitute = (props: ScheduleGroupProps): ScheduleGroup => new ScheduleGroup(props);

  private copyWith = (updates: Partial<ScheduleGroupProps>): ScheduleGroup =>
    new ScheduleGroup({ ...this.props, ...updates, version: this.props.version + 1, updatedAt: new Date() });

  /**
   * Convenient method for usecases to apply arbitrary updates.
   */
  public withUpdates(updates: Partial<ScheduleGroupProps>): ScheduleGroup {
    return this.copyWith(updates);
  }

  public pause = (): ScheduleGroup => {
    if (this.props.status === GroupStatus.ARCHIVED) throwValidationError('Cannot pause an archived group', this);
    return this.copyWith({ status: GroupStatus.PAUSED });
  };

  public resume = (): ScheduleGroup => {
    if (this.props.status !== GroupStatus.PAUSED) throwValidationError('Can only resume a paused group', this);
    return this.copyWith({ status: GroupStatus.ACTIVE });
  };

  public markPartial = (): ScheduleGroup => this.copyWith({ status: GroupStatus.PARTIAL });
  public markCompleted = (): ScheduleGroup => this.copyWith({ status: GroupStatus.COMPLETED });

  public archive = (deletedBy: string): ScheduleGroup =>
    this.copyWith({ status: GroupStatus.ARCHIVED, deletedAt: new Date(), deletedBy });

  public updateContent = (content: string, title?: string): ScheduleGroup =>
    this.copyWith({ content, title });

  public updateMedia = (mediaUrls: string[]): ScheduleGroup =>
    this.copyWith({ mediaUrls });

  public updateScheduleTimes = (scheduleTimes: Date[]): ScheduleGroup => {
    if (scheduleTimes.length === 0) throwValidationError('At least one schedule time is required', this);
    if (scheduleTimes.length > GROUP_CONSTRAINTS.MAX_SCHEDULE_TIMES) throwValidationError('Maximum schedule times exceeded', this);
    return this.copyWith({ scheduleTimes: scheduleTimes.map(time => ({ time, status: 'pending' as ScheduleTimeStatus })) });
  };

  public addAccount = (accountId: string): ScheduleGroup => {
    if (this.props.accountIds.includes(accountId)) throwValidationError('Account already in group', this);
    if (this.props.accountIds.length >= GROUP_CONSTRAINTS.MAX_ACCOUNTS_PER_GROUP) throwValidationError('Maximum accounts exceeded', this);
    return this.copyWith({ accountIds: [...this.props.accountIds, accountId] });
  };

  public removeAccount = (accountId: string): ScheduleGroup => {
    if (!this.props.accountIds.includes(accountId)) throwValidationError('Account not in group', this);
    return this.copyWith({ accountIds: this.props.accountIds.filter(id => id !== accountId) });
  };

  public isActive = (): boolean => this.props.status === GroupStatus.ACTIVE;
  public isPaused = (): boolean => this.props.status === GroupStatus.PAUSED;
  public isArchived = (): boolean => this.props.status === GroupStatus.ARCHIVED;
  public isDeleted = (): boolean => this.props.deletedAt !== null;

  public getFutureScheduleTimes = (): ScheduleTimeEntry[] => {
    const now = new Date();
    return this.props.scheduleTimes.filter(e => e.time > now);
  };

  public getPendingScheduleTimes = (): ScheduleTimeEntry[] =>
    this.props.scheduleTimes.filter(e => e.status === 'pending');

  public isAllTimesCompleted = (): boolean =>
    this.props.scheduleTimes.every(e => ['published', 'failed', 'cancelled'].includes(e.status));

  public markTimePublished = (time: Date, accountId: string, platformPostId: string): ScheduleGroup => {
    const updatedTimes = this.props.scheduleTimes.map(entry => {
      if (Math.abs(entry.time.getTime() - time.getTime()) >= TIME_MATCH_THRESHOLD_MS) return entry;
      const accountPostIds = { ...entry.accountPostIds, [accountId]: platformPostId };
      const allPublished = this.props.accountIds.every(id => accountPostIds[id]);
      return {
        ...entry,
        accountPostIds,
        status: (allPublished ? 'published' : entry.status) as ScheduleTimeStatus,
        publishedAt: allPublished ? new Date() : entry.publishedAt,
        platformPostId: allPublished ? platformPostId : entry.platformPostId,
      };
    });
    return this.copyWith({ scheduleTimes: updatedTimes });
  };

  public markTimeFailed = (time: Date): ScheduleGroup => {
    const updatedTimes = this.props.scheduleTimes.map(entry =>
      Math.abs(entry.time.getTime() - time.getTime()) < TIME_MATCH_THRESHOLD_MS ? { ...entry, status: 'failed' as ScheduleTimeStatus } : entry
    );
    return this.copyWith({ scheduleTimes: updatedTimes });
  };

  public getTotalPostCount = (): number => this.props.scheduleTimes.length * this.props.accountIds.length;
  public getPendingPostCount = (): number => this.getPendingScheduleTimes().length * this.props.accountIds.length;
}

const validateCreate = (params: CreateScheduleGroupParams) => {
  const context = { requestId: '', businessId: params.userId || '', platform: params.platform || 'system' };
  if (!params.scheduleTimes?.length) throw new ValidationError({ ...context, action: 'create_group' }, 'At least one schedule time required');
  if (params.scheduleTimes.length > GROUP_CONSTRAINTS.MAX_SCHEDULE_TIMES) throw new ValidationError({ ...context, action: 'create_group' }, 'Maximum schedule times exceeded');
  if (!params.accountIds?.length) throw new ValidationError({ ...context, action: 'create_group' }, 'At least one account required');
  if (params.accountIds.length > GROUP_CONSTRAINTS.MAX_ACCOUNTS_PER_GROUP) throw new ValidationError({ ...context, action: 'create_group' }, 'Maximum accounts exceeded');
};

const throwValidationError = (message: string, group: ScheduleGroup) => {
  throw new ValidationError({ requestId: '', businessId: group.userId, platform: group.platform, action: 'group_action', metadata: { groupId: group.id.value } }, message);
};

export {
  CreateScheduleGroupParams,
  GROUP_CONSTRAINTS,
  GroupStatus,
  ScheduleGroup,
  ScheduleGroupId,
  ScheduleGroupProps,
  ScheduleTimeEntry,
  ScheduleTimeStatus,
};
