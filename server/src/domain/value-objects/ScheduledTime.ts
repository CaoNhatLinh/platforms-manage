import { ValidationError } from '../errors';

const MS_PER_SECOND = 1000;
const MS_PER_MINUTE = MS_PER_SECOND * 60;
const MS_PER_DAY = MS_PER_MINUTE * 60 * 24;
const MIN_SCHEDULE_MINUTES = 10;
const MAX_SCHEDULE_DAYS = 75;

class ScheduledTime {
  private constructor(public readonly value: Date) { }

  public static create = (scheduledAt: Date, skipValidation = false): ScheduledTime => {
    if (!skipValidation) {
      const now = new Date();
      const minTime = new Date(now.getTime() + MIN_SCHEDULE_MINUTES * MS_PER_MINUTE);
      const maxTime = new Date(now.getTime() + MAX_SCHEDULE_DAYS * MS_PER_DAY);

      if (scheduledAt < minTime) {
        throw new ValidationError(
          {
            requestId: '',
            businessId: '',
            platform: 'system',
            action: 'validate_scheduled_time',
            metadata: {
              scheduledAt: scheduledAt.toISOString(),
              minTime: minTime.toISOString(),
              minMinutes: MIN_SCHEDULE_MINUTES,
            },
          },
          `Scheduled time must be at least ${MIN_SCHEDULE_MINUTES} minutes in the future`
        );
      }

      if (scheduledAt > maxTime) {
        throw new ValidationError(
          {
            requestId: '',
            businessId: '',
            platform: 'system',
            action: 'validate_scheduled_time',
            metadata: {
              scheduledAt: scheduledAt.toISOString(),
              maxTime: maxTime.toISOString(),
              maxDays: MAX_SCHEDULE_DAYS,
            },
          },
          `Scheduled time must be within ${MAX_SCHEDULE_DAYS} days from now`
        );
      }
    }
    return new ScheduledTime(scheduledAt);
  };

  public isAfter = (other: ScheduledTime): boolean => this.value > other.value;
  public isBefore = (other: ScheduledTime): boolean => this.value < other.value;

  public isWithinFacebookLimit = (): boolean => {
    const FACEBOOK_MAX_SCHEDULE_DAYS = 30;
    const now = new Date();
    const maxFacebookTime = new Date(now.getTime() + FACEBOOK_MAX_SCHEDULE_DAYS * MS_PER_DAY);
    return this.value <= maxFacebookTime;
  };

  public toUnixTimestamp = (): number => Math.floor(this.value.getTime() / MS_PER_SECOND);
}

export { ScheduledTime };
