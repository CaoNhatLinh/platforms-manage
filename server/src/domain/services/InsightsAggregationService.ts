import { DailyValue } from './ChartDataFormatterService';

interface RawPost {
  id: string;
  type: string;
  views?: number;
  reactions?: number;
  comments?: number;
  shares?: number;
  created_time?: string;
}

interface ContentStatsData {
  published: {
    type: string;
    label: string;
    count: number;
  }[];
  interactions: {
    type: string;
    label: string;
    count: number;
  }[];
  views: {
    type: string;
    label: string;
    count: number;
  }[];
  total: number;
}

interface DemographicBreakdown {
  ageGroups: { range: string; count: number; percentage: number }[];
  gender: { type: string; count: number; percentage: number }[];
  topCities: { city: string; count: number }[];
}

interface AggregatedMetrics {
  [metricName: string]: number;
}

class InsightsAggregationService {
  public aggregatePageMetrics = (
    dailyValues: Record<string, DailyValue[]>,
    aggregationMethod: 'sum' | 'max' | 'latest' = 'sum'
  ): AggregatedMetrics => {
    const metrics: AggregatedMetrics = {};

    Object.entries(dailyValues).forEach(([metricName, values]) => {
      if (values.length === 0) {
        metrics[metricName] = 0;
        return;
      }

      switch (aggregationMethod) {
        case 'sum':
          metrics[metricName] = values.reduce((sum, v) => sum + (v.value || 0), 0);
          break;
        case 'max':
          metrics[metricName] = Math.max(...values.map((v) => v.value || 0));
          break;
        case 'latest':
          metrics[metricName] = values[values.length - 1]?.value || 0;
          break;
      }
    });

    return metrics;
  };

  public aggregateContentStats = (posts: RawPost[]): ContentStatsData => {
    const stats: Record<string, { count: number; engagement: number; views: number }> = {};

    posts.forEach((post) => {
      const type = post.type || 'text';
      if (!stats[type]) stats[type] = { count: 0, engagement: 0, views: 0 };

      stats[type].count++;
      stats[type].views += post.views || 0;
      stats[type].engagement += (post.reactions || 0) + (post.comments || 0) + (post.shares || 0);
    });

    const typeConfig: Record<string, { label: string }> = {
      image: { label: 'Photo' },
      video: { label: 'Video' },
      text: { label: 'Text' },
      link: { label: 'Link' },
      reel: { label: 'Reel' },
      story: { label: 'Story' },
    };

    return {
      published: Object.entries(stats).map(([type, data]) => ({
        type,
        label: typeConfig[type]?.label || type,
        count: data.count,
      })),
      interactions: Object.entries(stats).map(([type, data]) => ({
        type,
        label: typeConfig[type]?.label || type,
        count: data.engagement,
      })),
      views: Object.entries(stats).map(([type, data]) => ({
        type,
        label: typeConfig[type]?.label || type,
        count: data.views,
      })),
      total: posts.length,
    };
  };

  public aggregateDemographics = (genderAge: Record<string, number>): DemographicBreakdown => {
    const ageGroups: Record<string, number> = {};
    const genderCounts: Record<string, number> = { F: 0, M: 0, U: 0 };
    let total = 0;

    Object.entries(genderAge).forEach(([key, value]) => {
      total += value;
      const parts = key.split('.');
      if (parts.length === 2) {
        const [gender, ageRange] = parts;
        ageGroups[ageRange] = (ageGroups[ageRange] || 0) + value;
        if (gender in genderCounts) genderCounts[gender] += value;
      }
    });

    return {
      ageGroups: Object.entries(ageGroups)
        .map(([range, count]) => ({
          range,
          count,
          percentage: total > 0 ? Math.round((count / total) * 100) : 0,
        }))
        .sort((a, b) => b.count - a.count),
      gender: Object.entries(genderCounts)
        .filter(([_, count]) => count > 0)
        .map(([type, count]) => ({
          type: type === 'F' ? 'Female' : type === 'M' ? 'Male' : 'Unknown',
          count,
          percentage: total > 0 ? Math.round((count / total) * 100) : 0,
        })),
      topCities: [],
    };
  };
}

export {
  AggregatedMetrics,
  ContentStatsData,
  DemographicBreakdown,
  InsightsAggregationService,
  RawPost,
};
