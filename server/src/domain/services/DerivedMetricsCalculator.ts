interface InteractionMetrics {
  reactions?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  clicks?: number;
}

class DerivedMetricsCalculator {
  public calculateEngagement = (metrics: InteractionMetrics): number => {
    const reactions = metrics.reactions || metrics.likes || 0;
    const comments = metrics.comments || 0;
    const shares = metrics.shares || 0;
    return reactions + comments + shares;
  };

  public calculateEngagementRate = (engagement: number, reach: number): number => {
    if (reach <= 0) return 0;
    const rate = (engagement / reach) * 100;
    return Math.round(rate * 100) / 100;
  };

  public calculateTrend = (current: number, previous: number): number => {
    if (previous === 0) return current > 0 ? 100 : 0;
    return Math.round(((current - previous) / previous) * 100);
  };

  public calculateDelta = (current: number, previous: number): number => {
    return current - previous;
  };
}

export { DerivedMetricsCalculator, InteractionMetrics };
