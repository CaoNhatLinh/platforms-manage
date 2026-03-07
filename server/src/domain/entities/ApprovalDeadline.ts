type UrgencyLevel = 'normal' | 'warning' | 'critical' | 'overdue';
type ReminderType = 'email' | 'push' | 'in_app';

interface DeadlineId {
  readonly value: string;
}

interface DeadlineReminder {
  sentAt: Date;
  type: ReminderType;
  recipientId: string;
}

interface ApprovalDeadlineProps {
  id: DeadlineId;
  postId: string;
  deadline: Date;
  setBy: string;
  setByName: string;
  assignedTo: string | null;
  assignedToName: string | null;
  reminders: DeadlineReminder[];
  escalatedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const MS_PER_HOUR = 3600000;
const URGENCY_CRITICAL_HOURS = 2;
const URGENCY_WARNING_HOURS = 8;
const REMINDER_THRESHOLDS_HOURS = [24, 8, 2] as const;

class ApprovalDeadline {
  private constructor(private readonly props: ApprovalDeadlineProps) { }

  get id() { return this.props.id; }
  get postId() { return this.props.postId; }
  get deadline() { return this.props.deadline; }
  get setBy() { return this.props.setBy; }
  get setByName() { return this.props.setByName; }
  get assignedTo() { return this.props.assignedTo; }
  get assignedToName() { return this.props.assignedToName; }
  get reminders() { return this.props.reminders; }
  get escalatedAt() { return this.props.escalatedAt; }
  get createdAt() { return this.props.createdAt; }
  get updatedAt() { return this.props.updatedAt; }

  public static create = (params: Omit<ApprovalDeadlineProps, 'assignedTo' | 'assignedToName' | 'reminders' | 'escalatedAt' | 'createdAt' | 'updatedAt'> & Partial<ApprovalDeadlineProps>): ApprovalDeadline =>
    new ApprovalDeadline({
      ...params,
      assignedTo: params.assignedTo || null,
      assignedToName: params.assignedToName || null,
      reminders: params.reminders || [],
      escalatedAt: params.escalatedAt || null,
      createdAt: params.createdAt || new Date(),
      updatedAt: params.updatedAt || new Date()
    });

  public static reconstitute = (props: ApprovalDeadlineProps): ApprovalDeadline => new ApprovalDeadline(props);

  private copyWith = (updates: Partial<ApprovalDeadlineProps>): ApprovalDeadline =>
    new ApprovalDeadline({ ...this.props, ...updates, updatedAt: new Date() });

  public getUrgencyLevel = (): UrgencyLevel => {
    const hours = this.getHoursRemaining();
    if (hours < 0) return 'overdue';
    if (hours <= URGENCY_CRITICAL_HOURS) return 'critical';
    if (hours <= URGENCY_WARNING_HOURS) return 'warning';
    return 'normal';
  };

  public toJSON = () => ({
    id: this.id.value,
      postId: this.postId,
      deadline: this.deadline.toISOString(),
      setBy: this.setBy,
      setByName: this.setByName,
      assignedTo: this.assignedTo,
      assignedToName: this.assignedToName,
      reminders: this.reminders.map((r) => ({
        sentAt: r.sentAt.toISOString(),
        type: r.type,
        recipientId: r.recipientId,
      })),
      escalatedAt: this.escalatedAt ? this.escalatedAt.toISOString() : null,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString(),
    });

  public getHoursRemaining = (): number => (this.deadline.getTime() - Date.now()) / MS_PER_HOUR;

  public needsReminder = (): boolean => {
    const hours = this.getHoursRemaining();
    if (hours <= 0) return false;

    return REMINDER_THRESHOLDS_HOURS.some((t, index) => {
      if (hours > t) return false;
      const next = REMINDER_THRESHOLDS_HOURS[index + 1];
      const window = next ? t - next : t;
      return !this.reminders.some(r => (Date.now() - r.sentAt.getTime()) / MS_PER_HOUR < window);
    });
  };

  public withReminder = (reminder: DeadlineReminder): ApprovalDeadline =>
    this.copyWith({ reminders: [...this.props.reminders, reminder] });

  public withEscalation = (): ApprovalDeadline =>
    this.copyWith({ escalatedAt: new Date() });
}

export {
  ApprovalDeadline,
  ApprovalDeadlineProps,
  DeadlineId,
  DeadlineReminder,
  ReminderType,
  UrgencyLevel,
};
