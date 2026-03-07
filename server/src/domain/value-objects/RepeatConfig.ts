type RepeatFrequency = 'daily' | 'weekly' | 'monthly';

interface RepeatConfig {
  frequency: RepeatFrequency;
  occurrenceIndex?: number;
  parentPostId?: string;
  repeatCount: number;
}

interface RepeatValidationResult {
  valid: boolean;
  error?: string;
}

const VALID_FREQUENCIES: readonly RepeatFrequency[] = ['daily', 'weekly', 'monthly'] as const;
const MIN_REPEAT_COUNT = 1;
const MAX_REPEAT_COUNT = 50;
const DAYS_PER_WEEK = 7;

const FREQUENCY_INCREMENTERS: Record<RepeatFrequency, (date: Date, offset: number) => void> = {
  daily: (date, offset) => date.setDate(date.getDate() + offset),
  weekly: (date, offset) => date.setDate(date.getDate() + offset * DAYS_PER_WEEK),
  monthly: (date, offset) => date.setMonth(date.getMonth() + offset),
};

const calculateRepeatSchedules = (
  baseTime: Date,
  config: Pick<RepeatConfig, 'frequency' | 'repeatCount'>,
): Date[] => {
  const incrementer = FREQUENCY_INCREMENTERS[config.frequency];
  const schedules: Date[] = [new Date(baseTime)];

  for (let i = 1; i < config.repeatCount; i++) {
    const nextTime = new Date(baseTime);
    incrementer(nextTime, i);
    schedules.push(nextTime);
  }

  return schedules;
};

const validateRepeatConfig = (config: RepeatConfig): RepeatValidationResult => {
  if (!VALID_FREQUENCIES.includes(config.frequency)) {
    return { valid: false, error: `Invalid frequency. Must be one of: ${VALID_FREQUENCIES.join(', ')}.` };
  }

  if (config.repeatCount < MIN_REPEAT_COUNT || config.repeatCount > MAX_REPEAT_COUNT) {
    return { valid: false, error: `Repeat count must be between ${MIN_REPEAT_COUNT} and ${MAX_REPEAT_COUNT}.` };
  }

  return { valid: true };
};

export { calculateRepeatSchedules, RepeatConfig, RepeatFrequency, RepeatValidationResult, validateRepeatConfig };
