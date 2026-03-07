import { ValidationError } from '../errors/DomainError';

interface PeriodRange {
  sinceTs: number;
  untilTs: number;
}

interface Metrics {
  [key: string]: number;
}

interface TrendPercentages {
  [key: string]: number;
}

class TrendsCalculationService {
  public calculateTrends = (current: Metrics, previous: Metrics): TrendPercentages => {
    const trends: TrendPercentages = {};

    Object.keys(current).forEach((key) => {
      const curr = current[key] || 0;
      const prev = previous[key] || 0;

      if (prev > 0) {
        trends[key] = Math.round(((curr - prev) / prev) * 100);
      } else {
        trends[key] = curr > 0 ? 100 : 0;
      }
    });

    return trends;
  };

  public calculatePreviousPeriod = (sinceTs: number, untilTs: number): PeriodRange => {
    const periodLength = untilTs - sinceTs;
    return {
      sinceTs: sinceTs - periodLength,
      untilTs: sinceTs,
    };
  };

  public validatePeriod = (sinceTs: number, untilTs: number): void => {
    const context = {
      requestId: '',
      businessId: 'system',
      platform: 'trends',
      action: 'validate_period',
    };

    if (sinceTs >= untilTs) {
      throw new ValidationError(context, 'Invalid period: since must be before until');
    }

    if (sinceTs < 0 || untilTs < 0) {
      throw new ValidationError(context, 'Invalid period: timestamps must be positive');
    }

    const MAX_PERIOD_SECONDS = 365 * 24 * 60 * 60;
    if (untilTs - sinceTs > MAX_PERIOD_SECONDS) {
      throw new ValidationError(context, 'Invalid period: maximum 1 year allowed');
    }
  };
}

export { Metrics, PeriodRange, TrendPercentages, TrendsCalculationService };
