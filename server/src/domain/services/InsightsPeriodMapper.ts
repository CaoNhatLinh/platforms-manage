const SECONDS_PER_DAY = 86400;

type UserPeriod = 'day' | '7d' | 'week' | '28d' | 'month' | 'days_28' | string;
type FacebookApiPeriod = 'day' | 'week' | 'days_28' | 'lifetime';
type AggregationMethod = 'sum' | 'max' | 'latest';

interface PeriodMapping {
  apiPeriod: FacebookApiPeriod;
  aggregation: AggregationMethod;
}

class InsightsPeriodMapper {
  public mapToApiPeriod = (period: UserPeriod, daysDiff?: number): PeriodMapping => {
    if (daysDiff !== undefined) {
      if (daysDiff <= 7) return { apiPeriod: 'day', aggregation: 'sum' };
      if (daysDiff <= 28) return { apiPeriod: 'week', aggregation: 'sum' };
      return { apiPeriod: 'days_28', aggregation: 'max' };
    }

    switch (period) {
      case 'day':
      case '7d':
        return { apiPeriod: 'day', aggregation: 'sum' };
      case 'week':
        return { apiPeriod: 'week', aggregation: 'sum' };
      case '28d':
      case 'month':
      case 'days_28':
        return { apiPeriod: 'days_28', aggregation: 'max' };
      case 'lifetime':
        return { apiPeriod: 'lifetime', aggregation: 'latest' };
      default:
        return { apiPeriod: 'days_28', aggregation: 'max' };
    }
  };

  public getAggregationForMetric = (
    metricName: string,
    defaultMethod: AggregationMethod = 'sum'
  ): AggregationMethod => {
    if (metricName === 'page_impressions_unique' || metricName.includes('_unique')) return 'max';
    if (metricName === 'page_follows' || metricName === 'page_fans') return 'latest';
    return defaultMethod;
  };

  public calculateDaysDiff = (sinceTs: number, untilTs: number): number => {
    return Math.ceil((untilTs - sinceTs) / SECONDS_PER_DAY);
  };

  public isValidPeriod = (period: string): boolean => {
    const validPeriods = ['day', '7d', 'week', '28d', 'month', 'days_28', 'lifetime'];
    return validPeriods.includes(period);
  };
}

export {
  AggregationMethod,
  FacebookApiPeriod,
  InsightsPeriodMapper,
  PeriodMapping,
  UserPeriod,
};
