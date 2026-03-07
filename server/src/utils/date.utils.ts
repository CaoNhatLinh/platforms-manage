const TIME_CONSTANTS = {
  HOURS_PER_DAY: 24,
  MINUTES_PER_HOUR: 60,
  SECONDS_PER_MINUTE: 60,
  MILLISECONDS_PER_SECOND: 1000,
  END_OF_DAY_HOURS: 23,
  END_OF_DAY_MINUTES: 59,
  END_OF_DAY_SECONDS: 59,
  END_OF_DAY_MILLISECONDS: 999,
} as const;
export const getStartOfDay = (date: Date): Date => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};
export const getEndOfDay = (date: Date): Date => {
  const result = new Date(date);
  result.setHours(
    TIME_CONSTANTS.END_OF_DAY_HOURS,
    TIME_CONSTANTS.END_OF_DAY_MINUTES,
    TIME_CONSTANTS.END_OF_DAY_SECONDS,
    TIME_CONSTANTS.END_OF_DAY_MILLISECONDS
  );
  return result;
};
export const getStartOfMonth = (date: Date): Date => {
  return new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0);
};
export const getEndOfMonth = (date: Date): Date => {
  return new Date(
    date.getFullYear(),
    date.getMonth() + 1,
    0,
    TIME_CONSTANTS.END_OF_DAY_HOURS,
    TIME_CONSTANTS.END_OF_DAY_MINUTES,
    TIME_CONSTANTS.END_OF_DAY_SECONDS,
    TIME_CONSTANTS.END_OF_DAY_MILLISECONDS
  );
};
export const isDateInRange = (date: Date, start?: Date, end?: Date): boolean => {
  const timestamp = date.getTime();
  return (
    !(start !== undefined && timestamp < start.getTime()) &&
    !(end !== undefined && timestamp > end.getTime())
  );
};
export const formatDateISO = (date: Date): string => {
  return date.toISOString().split('T')[0];
};
export const parseDate = (value: string | Date | number): Date => {
  if (value instanceof Date) {
    return value;
  }
  if (typeof value === 'number') {
    return new Date(value);
  }
  return new Date(value);
};
export const getRelativeTime = (date: Date): string => {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSecs = Math.floor(diffMs / TIME_CONSTANTS.MILLISECONDS_PER_SECOND);
  const diffMins = Math.floor(diffSecs / TIME_CONSTANTS.SECONDS_PER_MINUTE);
  const diffHours = Math.floor(diffMins / TIME_CONSTANTS.MINUTES_PER_HOUR);
  const diffDays = Math.floor(diffHours / TIME_CONSTANTS.HOURS_PER_DAY);

  if (diffDays > 0) {
    return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  }
  if (diffHours > 0) {
    return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  }
  if (diffMins > 0) {
    return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  }
  return 'just now';
};
export const isToday = (date: Date): boolean => {
  const today = new Date();
  return date.toDateString() === today.toDateString();
};
export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};
