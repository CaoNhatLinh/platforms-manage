import { InsightType, GetInsightsOptions, InsightData } from '@domain/ports/IInsightProviderPort';
import { ILogger } from '@domain/ports/ILogger';
import { DerivedMetricsCalculator } from '@domain/services/DerivedMetricsCalculator';

import { IG_CONSTANTS } from './constants';
import { InstagramClient } from './InstagramClient';

export class InstagramInsightsProvider {
  private readonly metricsCalc = new DerivedMetricsCalculator();

  constructor(
    private readonly client: InstagramClient,
    private readonly logger: ILogger,
    private readonly baseUrl: string = IG_CONSTANTS.API_URL
  ) {}

  public getSupportedInsightTypes(): InsightType[] {
    return [
      'overview',
      'page_content',
      'content_stats',
      'post_insights',
      'audience',
      'results',
      'top_content',
      'profile',
      'engagement',
      'reach',
    ];
  }

  public async getInsights(
    type: InsightType,
    options: GetInsightsOptions
  ): Promise<InsightData | null> {
    try {
      switch (type) {
        case 'overview':
          return await this.getAccountInsights(options);
        case 'engagement':
          return await this.getEngagementInsights(options);
        case 'content_stats':
          return null;
        case 'post_insights':
          return await this.getPostInsights(options);
        case 'top_content':
          return null;
        case 'audience':
          return await this.getAudience(options);
        case 'results':
          return await this.getResults(options);
        case 'profile':
          return await this.getProfileInsight(options);
        case 'reach':
          return await this.getMetricChart(options);
        case 'page_content':
          return await this.getAccountInsights(options);
        default:
          return null;
      }
    } catch (error) {
      this.logger.error('IG Insights failed', {
        requestId: '',
        businessId: options.entityId,
        platform: 'instagram',
        action: 'getInsights',
        metadata: { error: String(error), type },
      });
      return null;
    }
  }

  private async getAccountInsights(options: GetInsightsOptions): Promise<InsightData | null> {
    const targetId = await this.resolveTargetId(options.entityId, options.accessToken);
    const { since, until, sinceTs, untilTs, duration } = this.calculatePeriods(options);
    const prevUntilTs = sinceTs;
    const prevSinceTs = sinceTs - duration;

    const SAFE_HISTORY_MS = 500 * 24 * 3600;
    const TWO_YEARS_AGO_TS = Math.floor(Date.now() / 1000) - SAFE_HISTORY_MS;
    const fetchPrev = prevSinceTs > TWO_YEARS_AGO_TS && prevUntilTs > prevSinceTs;

    const followers = await this.fetchFollowerCount(targetId, options.accessToken);

    const overviewMetrics = ['reach', 'views', 'total_interactions', 'profile_views'];

    const [currData, prevData] = await Promise.all([
      this.fetchAggregatedMetrics(targetId, options.accessToken, overviewMetrics, sinceTs, untilTs),
      fetchPrev
        ? this.fetchAggregatedMetrics(
            targetId,
            options.accessToken,
            overviewMetrics,
            prevSinceTs,
            prevUntilTs
          )
        : Promise.resolve({} as Record<string, number>),
    ]);

    const [followsCurr, followsPrev] = await Promise.all([
      this.fetchFollowsGrowth(targetId, options.accessToken, sinceTs, untilTs),
      fetchPrev
        ? this.fetchFollowsGrowth(targetId, options.accessToken, prevSinceTs, prevUntilTs)
        : Promise.resolve(0),
    ]);
    // 'views', 'profile_views' ph?i fetch daily b?ng total_value
    const [viewsChartData, reachChartData, visitsChartData, reachBreakdown] = await Promise.all([
      this.fetchViewsWithBreakdown(targetId, options.accessToken, sinceTs, untilTs),
      this.fetchTimeSeriesMetric(targetId, options.accessToken, 'reach', sinceTs, untilTs),
      this.fetchDailyMetricChart(targetId, options.accessToken, 'profile_views', sinceTs, untilTs),
      this.fetchMetricWithBreakdown(targetId, options.accessToken, 'reach', sinceTs, untilTs),
    ]);

    const current = {
      reach: currData['reach'] || reachBreakdown.total || 0,
      views: currData['views'] || viewsChartData.total || 0,
      total_interactions: currData['total_interactions'] || 0,
      profile_views: currData['profile_views'] || 0,
    };

    const prev = {
      reach: prevData['reach'] || 0,
      views: prevData['views'] || 0,
      total_interactions: prevData['total_interactions'] || 0,
      profile_views: prevData['profile_views'] || 0,
    };

    const getTrend = (key: keyof typeof current) =>
      this.metricsCalc.calculateTrend(current[key] || 0, prev[key] || 0);
    const days = Math.ceil(duration / 86400);

    const breakdownsObj: Record<string, { label: string; value: number }[]> = {};

    if (viewsChartData.breakdowns && viewsChartData.breakdowns.length > 0) {
      breakdownsObj.views = viewsChartData.breakdowns.map((bd) => ({
        label: bd.label,
        value: bd.value,
      }));
    }

    if (reachBreakdown.breakdowns && reachBreakdown.breakdowns.length > 0) {
      breakdownsObj.reach = reachBreakdown.breakdowns.map((bd) => ({
        label: bd.label,
        value: bd.value,
      }));
    }

    return {
      type: 'overview',
      data: {
        platform: 'instagram',

        metrics: {
          views: { value: current.views, trend: getTrend('views') },
          reach: { value: current.reach, trend: getTrend('reach') },
          interactions: {
            value: current.total_interactions,
            trend: getTrend('total_interactions'),
          },
          follows: {
            value: followers,
            trend: this.metricsCalc.calculateTrend(followsCurr, followsPrev),
          },
        },

        followers,
        reach: current.reach,
        views: current.views,
        engagement: current.total_interactions,
        visits: current.profile_views,

        reachTrend: getTrend('reach'),
        viewsTrend: getTrend('views'),
        interactionsTrend: getTrend('total_interactions'),
        visitsTrend: getTrend('profile_views'),
        followsTrend: this.metricsCalc.calculateTrend(followsCurr, followsPrev),

        period: { since, until, label: `${days}d` },
        periodSince: since.toISOString(),
        periodUntil: until.toISOString(),
        periodDays: days,

        breakdowns: Object.keys(breakdownsObj).length > 0 ? breakdownsObj : undefined,
      } as any,
    };
  }

  private async getResults(options: GetInsightsOptions): Promise<InsightData | null> {
    const targetId = await this.resolveTargetId(options.entityId, options.accessToken);
    const { since, until, sinceTs, untilTs, duration } = this.calculatePeriods(options);
    const prevUntilTs = sinceTs;
    const prevSinceTs = sinceTs - duration;

    const SAFE_HISTORY_MS = 500 * 24 * 3600;
    const TWO_YEARS_AGO_TS = Math.floor(Date.now() / 1000) - SAFE_HISTORY_MS;
    const fetchPrev = prevSinceTs > TWO_YEARS_AGO_TS && prevUntilTs > prevSinceTs;

    const contactClicks = await this.fetchContactButtonBreakdown(
      targetId,
      options.accessToken,
      sinceTs,
      untilTs
    );
    const prevContactClicks = fetchPrev
      ? await this.fetchContactButtonBreakdown(
          targetId,
          options.accessToken,
          prevSinceTs,
          prevUntilTs
        )
      : ({} as Record<string, number>);

    const [reachChartData, prevReachChartData] = await Promise.all([
      this.fetchTimeSeriesMetric(targetId, options.accessToken, 'reach', sinceTs, untilTs),
      fetchPrev
        ? this.fetchTimeSeriesMetric(
            targetId,
            options.accessToken,
            'reach',
            prevSinceTs,
            prevUntilTs
          )
        : Promise.resolve([]),
    ]);

    const viewsData = await this.fetchViewsWithBreakdown(
      targetId,
      options.accessToken,
      sinceTs,
      untilTs
    );
    const prevViewsData = fetchPrev
      ? await this.fetchViewsWithBreakdown(targetId, options.accessToken, prevSinceTs, prevUntilTs)
      : { total: 0, chartData: [], breakdowns: [] };

    const [visitsChartData, interactionsChartData] = await Promise.all([
      this.fetchDailyMetricChart(targetId, options.accessToken, 'profile_views', sinceTs, untilTs),
      this.fetchDailyMetricChart(
        targetId,
        options.accessToken,
        'total_interactions',
        sinceTs,
        untilTs
      ),
    ]);

    const metricsToFetch = ['total_interactions', 'profile_views', 'website_clicks'];
    const [currAggData, prevAggData, followsCurr, followsPrev] = await Promise.all([
      this.fetchAggregatedMetrics(targetId, options.accessToken, metricsToFetch, sinceTs, untilTs),
      fetchPrev
        ? this.fetchAggregatedMetrics(
            targetId,
            options.accessToken,
            metricsToFetch,
            prevSinceTs,
            prevUntilTs
          )
        : Promise.resolve({} as Record<string, number>),
      this.fetchFollowsGrowth(targetId, options.accessToken, sinceTs, untilTs),
      fetchPrev
        ? this.fetchFollowsGrowth(targetId, options.accessToken, prevSinceTs, prevUntilTs)
        : Promise.resolve(0),
    ]);

    const reachTotal = reachChartData.reduce((s, x) => s + x.value, 0);
    const prevReachTotal = prevReachChartData.reduce((s, x) => s + x.value, 0);

    const resultsData = {
      views: {
        total: viewsData.total,
        trend: this.metricsCalc.calculateTrend(viewsData.total, prevViewsData.total),
        chart: viewsData.chartData,
      },
      reach: {
        total: reachTotal,
        trend: this.metricsCalc.calculateTrend(reachTotal, prevReachTotal),
        chart: reachChartData,
      },
      interactions: {
        total: currAggData['total_interactions'] || 0,
        trend: this.metricsCalc.calculateTrend(
          currAggData['total_interactions'] || 0,
          prevAggData['total_interactions'] || 0
        ),
        chart: [],
      },
      visits: {
        total: currAggData['profile_views'] || 0,
        trend: this.metricsCalc.calculateTrend(
          currAggData['profile_views'] || 0,
          prevAggData['profile_views'] || 0
        ),
        chart: visitsChartData,
      },
      linkClicks: {
        total: currAggData['website_clicks'] || 0,
        trend: this.metricsCalc.calculateTrend(
          currAggData['website_clicks'] || 0,
          prevAggData['website_clicks'] || 0
        ),
        chart: [],
      },
    };

    const getContactTrend = (type: string) =>
      this.metricsCalc.calculateTrend(contactClicks[type] || 0, prevContactClicks[type] || 0);

    const totalClicks =
      (resultsData.linkClicks.total || 0) +
      (contactClicks['EMAIL'] || 0) +
      (contactClicks['CALL'] || 0) +
      (contactClicks['DIRECTION'] || 0) +
      (contactClicks['TEXT'] || 0);

    const prevTotalClicks =
      (prevAggData['website_clicks'] || 0) +
      (prevContactClicks['EMAIL'] || 0) +
      (prevContactClicks['CALL'] || 0) +
      (prevContactClicks['DIRECTION'] || 0) +
      (prevContactClicks['TEXT'] || 0);

    return {
      type: 'results',
      data: {
        platform: 'instagram',

        metrics: {
          views: {
            value: resultsData.views.total,
            trend: resultsData.views.trend,
            chartData: resultsData.views.chart,
          },
          reach: {
            value: resultsData.reach.total,
            trend: resultsData.reach.trend,
            chartData: resultsData.reach.chart,
          },
          interactions: {
            value: resultsData.interactions.total,
            trend: resultsData.interactions.trend,
            chartData: interactionsChartData,
          },
          visits: {
            value: resultsData.visits.total,
            trend: resultsData.visits.trend,
            chartData: resultsData.visits.chart,
          },
          follows: {
            value: followsCurr,
            trend: this.metricsCalc.calculateTrend(followsCurr, followsPrev),
            chartData: [],
          },
          clicks: {
            value: totalClicks,
            trend: this.metricsCalc.calculateTrend(totalClicks, prevTotalClicks),
            chartData: [],
            breakdowns: [
              { label: 'Website', value: resultsData.linkClicks.total || 0 },
              { label: 'Email', value: contactClicks['EMAIL'] || 0 },
              { label: 'Call', value: contactClicks['CALL'] || 0 },
              { label: 'Directions', value: contactClicks['DIRECTION'] || 0 },
              { label: 'Text', value: contactClicks['TEXT'] || 0 },
            ].filter((b) => b.value > 0),
          },
        },

        period: { since, until, label: `${Math.ceil(duration / 86400)}d` },
        periodSince: since.toISOString(),
        periodUntil: until.toISOString(),
      } as any,
    };
  }

  private async getMetricChart(options: GetInsightsOptions): Promise<InsightData | null> {
    this.logger.info('getMetricChart: Raw options received', {
      metadata: {
        metric: options.metric,
        since: options.since,
        until: options.until,
        sinceType: typeof options.since,
        untilType: typeof options.until,
        sinceIsDate: options.since instanceof Date,
        untilIsDate: options.until instanceof Date,
      },
    });

    const targetId = await this.resolveTargetId(options.entityId, options.accessToken);
    const { since, until, sinceTs, untilTs, duration } = this.calculatePeriods(options);
    const prevUntilTs = sinceTs;
    const prevSinceTs = sinceTs - duration;

    const SAFE_HISTORY_MS = 500 * 24 * 3600;
    const TWO_YEARS_AGO_TS = Math.floor(Date.now() / 1000) - SAFE_HISTORY_MS;
    const fetchPrev = prevSinceTs > TWO_YEARS_AGO_TS && prevUntilTs > prevSinceTs;

    let metric = options.metric || 'reach';
    if (metric === 'impressions') {
      metric = 'views';
    }
    if (metric === 'engagement') {
      metric = 'total_interactions';
    }

    this.logger.info(`getMetricChart: ${metric}`, {
      metadata: {
        sinceTs,
        untilTs,
        periodString: { since: since.toISOString(), until: until.toISOString() },
      },
    });

    let chartSeries: { date: string; value: number }[] = [];
    let total = 0;
    let prevTotal = 0;
    let breakdowns:
      | {
          id?: string;
          label: string;
          value: number;
          chartData?: { date: string; value: number }[];
        }[]
      | undefined;
    if (metric === 'views') {
      const viewsData = await this.fetchViewsWithBreakdown(
        targetId,
        options.accessToken,
        sinceTs,
        untilTs,
        options.contentType
      );
      chartSeries = viewsData.chartData;
      total = viewsData.total;
      breakdowns = viewsData.breakdowns;

      if (fetchPrev) {
        const prevViewsData = await this.fetchViewsWithBreakdown(
          targetId,
          options.accessToken,
          prevSinceTs,
          prevUntilTs
        );
        prevTotal = prevViewsData.total;
      }
    } else {
      if (metric === 'total_interactions' || metric === 'profile_views') {
        chartSeries = await this.fetchDailyMetricChart(
          targetId,
          options.accessToken,
          metric,
          sinceTs,
          untilTs
        );
      } else {
        chartSeries = await this.fetchTimeSeriesMetric(
          targetId,
          options.accessToken,
          metric,
          sinceTs,
          untilTs
        );
      }

      try {
        const agg = await this.fetchAggregatedMetrics(
          targetId,
          options.accessToken,
          [metric],
          sinceTs,
          untilTs
        );
        total = agg[metric] || 0;
      } catch {
        total = chartSeries.reduce((s, x) => s + x.value, 0);
      }

      if (fetchPrev) {
        try {
          const aggPrev = await this.fetchAggregatedMetrics(
            targetId,
            options.accessToken,
            [metric],
            prevSinceTs,
            prevUntilTs
          );
          prevTotal = aggPrev[metric] || 0;
        } catch {}
      }
    }

    const days = Math.ceil(duration / 86400);

    return {
      type: 'reach',
      data: {
        metric,
        total,
        trend: this.metricsCalc.calculateTrend(total, prevTotal),
        chartData: chartSeries,
        breakdowns,
        period: {
          since,
          until,
          days,
          label: `${days}d`,
        },
        days,
      },
    };
  }

  private async fetchViewsWithBreakdown(
    userId: string,
    accessToken: string,
    since: number,
    until: number,
    contentType = 'all'
  ): Promise<{
    total: number;
    chartData: { date: string; value: number }[];
    breakdowns: {
      id?: string;
      label: string;
      value: number;
      chartData: { date: string; value: number }[];
    }[];
  }> {
    if (since >= until) {
      return { total: 0, chartData: [], breakdowns: [] };
    }

    let total = 0;
    let chartData: { date: string; value: number }[] = [];
    const breakdownMap: Record<string, number> = {};

    try {
      const totalUrl = `${this.baseUrl}/${userId}/insights?metric=views&metric_type=total_value&period=day&since=${since}&until=${until}&access_token=${accessToken}`;
      const totalRes = await this.client.executeRequest<{ data: any[] }>(
        totalUrl,
        { method: 'GET' },
        { action: 'fetchViewsTotal' }
      );
      total = totalRes.data?.[0]?.total_value?.value || 0;
    } catch (e) {
      this.logger.warn('Failed to fetch views total', { metadata: { error: String(e) } });
    }

    try {
      const breakdownUrl = `${this.baseUrl}/${userId}/insights?metric=views&metric_type=total_value&period=day&breakdown=follow_type&since=${since}&until=${until}&access_token=${accessToken}`;
      const bdRes = await this.client.executeRequest<{ data: any[] }>(
        breakdownUrl,
        { method: 'GET' },
        { action: 'fetchViewsBreakdownFollowType' }
      );
      const results = bdRes.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];

      results.forEach((item: any) => {
        const followType = item.dimension_values?.[0];
        const value = item.value || 0;
        if (followType) {
          const label = followType.toUpperCase() === 'FOLLOWER' ? 'Followers' : 'Non-followers';
          breakdownMap[label] = (breakdownMap[label] || 0) + value;
        }
      });

      if (total === 0 && bdRes.data?.[0]?.total_value?.value) {
        total = bdRes.data[0].total_value.value;
      }
    } catch (e) {}

    const days = Math.ceil((until - since) / 86400);
    const MAX_DAILY_REQUESTS = 93;

    if (days <= MAX_DAILY_REQUESTS && days > 0) {
      const dailyPromises: Promise<{ date: string; value: number }>[] = [];
      const isFilter = contentType && contentType !== 'all';
      const metric = 'views';

      for (let i = 0; i < days; i++) {
        const dayStart = since + i * 86400;
        const dayEnd = dayStart + 86400;
        const dateStr = new Date(dayStart * 1000).toISOString().substring(0, 10);

        const url = isFilter
          ? `${this.baseUrl}/${userId}/insights?metric=${metric}&metric_type=total_value&period=day&breakdown=media_product_type&since=${dayStart}&until=${dayEnd}&access_token=${accessToken}`
          : `${this.baseUrl}/${userId}/insights?metric=${metric}&metric_type=total_value&period=day&since=${dayStart}&until=${dayEnd}&access_token=${accessToken}`;

        dailyPromises.push(
          this.client
            .executeRequest<{ data: any[] }>(
              url,
              { method: 'GET' },
              { action: `fetchDailyView:${dateStr}` }
            )
            .then((res) => {
              let val = 0;
              if (isFilter) {
                const results = res.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
                results.forEach((r: any) => {
                  const type = r.dimension_values?.[0];
                  const v = r.value || 0;

                  let match = false;
                  if (contentType === 'reels' && type === 'REELS') {
                    match = true;
                  }
                  if (
                    contentType === 'posts' &&
                    (type === 'FEED' || type === 'CAROUSEL_CONTAINER' || type === 'AD')
                  ) {
                    match = true;
                  }

                  if (match) {
                    val += v;
                  }
                });
              } else {
                val = res.data?.[0]?.total_value?.value || 0;
              }
              return { date: dateStr, value: val };
            })
            .catch(() => ({ date: dateStr, value: 0 }))
        );
      }

      try {
        const dailyResults = await Promise.all(dailyPromises);
        chartData = dailyResults
          .filter((d) => d.value >= 0)
          .sort((a, b) => a.date.localeCompare(b.date));

        if (isFilter) {
          total = chartData.reduce((s, x) => s + x.value, 0);
        }
      } catch {
        chartData = [];
      }
    }

    const breakdowns = Object.entries(breakdownMap)
      .filter(([, value]) => value > 0)
      .map(([label, value]) => ({
        id: 'follow_type',
        label,
        value,
        chartData: [] as { date: string; value: number }[],
      }));

    return { total, chartData, breakdowns };
  }

  private async fetchMetricWithBreakdown(
    userId: string,
    accessToken: string,
    metric: string,
    since: number,
    until: number
  ): Promise<{
    total: number;
    breakdowns: { id: string; label: string; value: number }[];
  }> {
    if (since >= until) {
      return { total: 0, breakdowns: [] };
    }

    const fetchChunk = async (s: number, u: number) => {
      let chunkTotal = 0;
      const chunkBreakdownMap: Record<string, number> = {};

      try {
        const totalUrl = `${this.baseUrl}/${userId}/insights?metric=${metric}&metric_type=total_value&period=day&since=${s}&until=${u}&access_token=${accessToken}`;
        const totalRes = await this.client.executeRequest<{ data: any[] }>(
          totalUrl,
          { method: 'GET' },
          { action: `fetchMetricTotal:${metric}` }
        );
        chunkTotal = totalRes.data?.[0]?.total_value?.value || 0;
      } catch (e) {}

      try {
        const breakdownUrl = `${this.baseUrl}/${userId}/insights?metric=${metric}&metric_type=total_value&period=day&breakdown=follow_type&since=${s}&until=${u}&access_token=${accessToken}`;
        const bdRes = await this.client.executeRequest<{ data: any[] }>(
          breakdownUrl,
          { method: 'GET' },
          { action: `fetchMetricBreakdown:${metric}` }
        );

        if (chunkTotal === 0 && bdRes.data?.[0]?.total_value?.value) {
          chunkTotal = bdRes.data[0].total_value.value;
        }

        const results = bdRes.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
        results.forEach((item: any) => {
          const followType = item.dimension_values?.[0];
          const val = item.value || 0;
          if (followType) {
            const label = followType.toUpperCase() === 'FOLLOWER' ? 'Followers' : 'Non-followers';
            chunkBreakdownMap[label] = (chunkBreakdownMap[label] || 0) + val;
          }
        });
      } catch (e) {}

      return { total: chunkTotal, map: chunkBreakdownMap };
    };

    const MAX_DAYS = 30;
    const THIRTY_DAYS_S = MAX_DAYS * 86400;

    let finalTotal = 0;
    const finalBreakdownMap: Record<string, number> = {};

    let currentSince = since;
    const promises = [];

    while (currentSince < until) {
      let currentUntil = currentSince + THIRTY_DAYS_S;
      if (currentUntil > until) {
        currentUntil = until;
      }

      promises.push(fetchChunk(currentSince, currentUntil));
      currentSince = currentUntil;
      if (currentSince >= until) {
        break;
      }
    }

    try {
      const results = await Promise.all(promises);
      results.forEach((res) => {
        finalTotal += res.total;
        Object.entries(res.map).forEach(([key, val]) => {
          finalBreakdownMap[key] = (finalBreakdownMap[key] || 0) + val;
        });
      });
    } catch (e) {
      this.logger.warn(`Failed to fetch ${metric} with breakdown (chunked)`, {
        metadata: { error: String(e) },
      });
    }

    const breakdowns = Object.entries(finalBreakdownMap)
      .filter(([, value]) => value > 0)
      .map(([label, value]) => ({
        id: 'follow_type',
        label,
        value,
      }));

    return { total: finalTotal, breakdowns };
  }

  private async fetchDailyMetric(
    userId: string,
    accessToken: string,
    metric: string,
    since: number,
    until: number,
    dateStr: string,
    metricType = 'total_value'
  ): Promise<{ date: string; value: number }> {
    try {
      const typeParam = metricType ? `&metric_type=${metricType}` : '';
      const url = `${this.baseUrl}/${userId}/insights?metric=${metric}${typeParam}&period=day&since=${since}&until=${until}&access_token=${accessToken}`;
      const res = await this.client.executeRequest<{ data: any[] }>(
        url,
        { method: 'GET' },
        { action: `fetchDailyMetric:${metric}:${dateStr}` }
      );
      if (metric === 'follower_count') {
        const val = res.data?.[0]?.values?.[0]?.value || 0;
        return { date: dateStr, value: val };
      }

      const value = res.data?.[0]?.total_value?.value || 0;
      return { date: dateStr, value };
    } catch {
      return { date: dateStr, value: 0 };
    }
  }

  private async fetchDailyMetricChart(
    userId: string,
    accessToken: string,
    metric: string,
    since: number,
    until: number
  ): Promise<{ date: string; value: number }[]> {
    if (since >= until) {
      return [];
    }
    const days = Math.ceil((until - since) / 86400);
    const MAX_DAILY_REQUESTS = 93;

    if (days > MAX_DAILY_REQUESTS || days <= 0) {
      this.logger.warn(`Too many days for daily fetch: ${days}. Limit: ${MAX_DAILY_REQUESTS}`, {
        requestId: 'system',
        businessId: userId,
        platform: 'instagram',
        action: 'fetchDailyMetricChart',
        metadata: { days, limit: MAX_DAILY_REQUESTS },
      });
      return [];
    }

    const dailyPromises: Promise<{ date: string; value: number }>[] = [];

    for (let i = 0; i < days; i++) {
      const dayStart = since + i * 86400;
      const dayEnd = dayStart + 86400;
      const dateStr = new Date(dayStart * 1000).toISOString().substring(0, 10);

      dailyPromises.push(
        this.fetchDailyMetric(userId, accessToken, metric, dayStart, dayEnd, dateStr)
      );
    }

    try {
      const dailyResults = await Promise.all(dailyPromises);
      return dailyResults.filter((d) => d.value >= 0).sort((a, b) => a.date.localeCompare(b.date));
    } catch {
      return [];
    }
  }

  private async getPostInsights(options: GetInsightsOptions): Promise<InsightData | null> {
    const url = `${this.baseUrl}/${options.entityId}/insights?metric=views,reach,total_interactions,likes,saved,comments,shares&access_token=${options.accessToken}`;
    try {
      const response = await this.client.executeRequest<{ data: any[] }>(
        url,
        { method: 'GET' },
        { action: 'getPostInsights' }
      );
      if (!response.data) {
        return null;
      }

      const getValue = (name: string) =>
        response.data.find((m) => m.name === name)?.values[0]?.value || 0;
      const views = getValue('views') || getValue('impressions') || getValue('plays') || 0;

      return {
        type: 'post_insights',
        data: {
          postId: options.entityId,
          reach: getValue('reach'),
          engagement: getValue('total_interactions'),
          impressions: views,
          views,
          saved: getValue('saved'),
          likes: getValue('likes'),
          comments: getValue('comments'),
          shares: getValue('shares'),
          metrics: response.data.map((m) => ({ name: m.name, value: m.values[0]?.value || 0 })),
        },
      };
    } catch (e) {
      return null;
    }
  }

  private async getEngagementInsights(options: GetInsightsOptions): Promise<InsightData | null> {
    const { since, until, sinceTs, untilTs } = this.calculatePeriods(options);
    const metrics = ['likes', 'comments', 'shares', 'saves', 'total_interactions'];

    const [data, viewsData] = await Promise.all([
      this.fetchAggregatedMetrics(options.entityId, options.accessToken, metrics, sinceTs, untilTs),
      this.fetchViewsBreakdown(options.entityId, options.accessToken, sinceTs, untilTs),
    ]);

    return {
      type: 'engagement',
      data: {
        totalEngagement: data['total_interactions'] || 0,
        period: { since, until },
        components: {
          likes: data['likes'] || 0,
          comments: data['comments'] || 0,
          shares: data['shares'] || 0,
          saves: data['saves'] || 0,
          reactions: data['likes'] || 0,
        },
        viewsBreakdown: {
          total: viewsData.total,
          byContentType: viewsData.breakdown,
        },
      },
    } as InsightData;
  }

  private async getAudience(options: GetInsightsOptions): Promise<InsightData | null> {
    try {
      const targetId = await this.resolveTargetId(options.entityId, options.accessToken);
      const metrics = ['audience_gender_age', 'audience_city', 'audience_country'];
      const url = `${this.baseUrl}/${targetId}/insights?metric=${metrics.join(',')}&period=lifetime&access_token=${options.accessToken}`;

      const res = await this.client.executeRequest<{ data: any[] }>(
        url,
        { method: 'GET' },
        { action: 'getAudience' }
      );
      const dataMap = new Map(res.data?.map((m) => [m.name, m.values[0]?.value || {}]) || []);

      const genderAge = dataMap.get('audience_gender_age') as Record<string, number>;
      const cities = dataMap.get('audience_city') as Record<string, number>;
      const countries = dataMap.get('audience_country') as Record<string, number>;

      let totalFollowers = 0;
      let male = 0,
        female = 0;
      const ageGroups: Record<string, number> = {};

      Object.entries(genderAge || {}).forEach(([key, val]) => {
        const [gender, age] = key.split('.');
        totalFollowers += val;
        if (gender === 'M') {
          male += val;
        }
        if (gender === 'F') {
          female += val;
        }
        ageGroups[age] = (ageGroups[age] || 0) + val;
      });

      return {
        type: 'audience',
        data: {
          totalFollowers,
          genderBreakdown: { male, female },
          ageGroups: Object.entries(ageGroups).map(([age, count]) => ({ age, count })),
          topCities: Object.entries(cities || {})
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([city, count]) => ({ city, count })),
          topCountries: Object.entries(countries || {})
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([country, count]) => ({ country, count })),
        },
      } as any;
    } catch {
      return {
        type: 'audience',
        data: {
          totalFollowers: 0,
          genderBreakdown: { male: 0, female: 0 },
          ageGroups: [],
          topCities: [],
        },
      };
    }
  }

  private async getProfileInsight(options: GetInsightsOptions): Promise<InsightData | null> {
    const fields =
      'id,username,name,biography,website,followers_count,follows_count,media_count,profile_picture_url';
    try {
      const res: any = await this.client.executeRequest(
        `${this.baseUrl}/${options.entityId}?fields=${fields}&access_token=${options.accessToken}`,
        { method: 'GET' },
        { action: 'getProfile' }
      );
      return {
        type: 'profile',
        data: {
          id: res.id,
          name: res.name,
          username: res.username,
          about: res.biography,
          avatarUrl: res.profile_picture_url,
          followersCount: res.followers_count,
          followingCount: res.follows_count,
          postCount: res.media_count,
          website: res.website,
        },
      };
    } catch {
      return null;
    }
  }

  private async fetchTimeSeriesMetric(
    userId: string,
    accessToken: string,
    metric: string,
    since: number,
    until: number
  ): Promise<{ date: string; value: number }[]> {
    if (since >= until) {
      return [];
    }

    const chunks: { since: number; until: number }[] = [];
    let currentSince = since;

    const CHUNK_SIZE = 29 * 86400;

    while (currentSince < until) {
      const currentUntil = Math.min(currentSince + CHUNK_SIZE, until);
      chunks.push({ since: currentSince, until: currentUntil });
      currentSince = currentUntil;
      if (currentSince >= until) {
        break;
      }
    }

    const promises = chunks.map((chunk) => {
      const url = `${this.baseUrl}/${userId}/insights?metric=${metric}&metric_type=time_series&period=day&since=${chunk.since}&until=${chunk.until}&access_token=${accessToken}`;
      return this.client
        .executeRequest<{ data: any[] }>(
          url,
          { method: 'GET' },
          { action: `fetchTimeSeries:${metric}:${chunk.since}` }
        )
        .then((res) => res.data?.[0]?.values || [])
        .catch((e) => {
          this.logger.warn(`Failed time series fetch chunk for ${metric}`, {
            metadata: { error: String(e), chunk },
          });
          return [];
        });
    });

    const results = await Promise.all(promises);
    const flatValues = results.flat();

    return flatValues
      .map((item: any) => ({
        date: (item.end_time || '').substring(0, 10),
        value: item.value || 0,
      }))
      .sort((a: any, b: any) => a.date.localeCompare(b.date));
  }

  private async fetchViewsBreakdown(
    userId: string,
    accessToken: string,
    since: number,
    until: number
  ): Promise<{ total: number; breakdown: { type: string; value: number }[] }> {
    const url = `${this.baseUrl}/${userId}/insights?metric=views&metric_type=total_value&period=day&breakdown=media_product_type&since=${since}&until=${until}&access_token=${accessToken}`;

    let total = 0;
    const rawMap: Record<string, number> = {};

    try {
      const res = await this.client.executeRequest<{ data: any[] }>(
        url,
        { method: 'GET' },
        { action: 'fetchViewsBreakdown' }
      );
      const results = res.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
      total = res.data?.[0]?.total_value?.value || 0;

      results.forEach((item: any) => {
        const type = item.dimension_values?.[0];
        const val = item.value || 0;
        if (type) {
          rawMap[type] = (rawMap[type] || 0) + val;
        }
      });

      this.logger.info('Views Breakdown Debug: Raw API Response', {
        metadata: {
          requestId: '',
          businessId: userId,
          rawMap,
        },
      });
    } catch {}

    const typeMapping: Record<string, string> = {
      FEED: 'feed',
      REELS: 'reels',
      REEL: 'reels',
      STORY: 'story',
      IGTV: 'igtv',
      AD: 'ad',
      CAROUSEL_ALBUM: 'feed',
      CAROUSEL_CONTAINER: 'feed',
    };

    const finalMap: Record<string, number> = {};
    Object.entries(rawMap).forEach(([rawKey, value]) => {
      const mappedType = typeMapping[rawKey] || 'other';
      finalMap[mappedType] = (finalMap[mappedType] || 0) + value;
    });

    const breakdown = Object.entries(finalMap).map(([type, value]) => ({ type, value }));

    if (total === 0 && breakdown.length > 0) {
      total = breakdown.reduce((sum, item) => sum + item.value, 0);
    }

    return { total, breakdown };
  }

  private async fetchContactButtonBreakdown(
    userId: string,
    accessToken: string,
    since: number,
    until: number
  ): Promise<Record<string, number>> {
    if (since >= until) {
      return {};
    }
    const url = `${this.baseUrl}/${userId}/insights?metric=profile_links_taps&metric_type=total_value&period=day&breakdown=contact_button_type&since=${since}&until=${until}&access_token=${accessToken}`;
    const result: Record<string, number> = {};

    try {
      const res = await this.client.executeRequest<{ data: any[] }>(
        url,
        { method: 'GET' },
        { action: 'fetchContactBreakdown' }
      );
      const breakdowns = res.data?.[0]?.total_value?.breakdowns?.[0]?.results || [];
      breakdowns.forEach((item: any) => {
        const type = item.dimension_values?.[0];
        const val = item.value || 0;
        if (type) {
          result[type] = val;
        }
      });
    } catch {}

    return result;
  }

  private async fetchAggregatedMetrics(
    userId: string,
    accessToken: string,
    metrics: string[],
    since: number,
    until: number
  ): Promise<Record<string, number>> {
    if (since >= until) {
      return {};
    }

    const fetchChunk = async (s: number, u: number, m: string[]) => {
      const url = `${this.baseUrl}/${userId}/insights?metric=${m.join(',')}&metric_type=total_value&period=day&since=${s}&until=${u}&access_token=${accessToken}`;
      try {
        const res = await this.client.executeRequest<{ data: any[] }>(
          url,
          { method: 'GET' },
          { action: 'fetchAggregatedMetrics:chunk' }
        );
        const pRes: Record<string, number> = {};
        res.data?.forEach((item: any) => {
          pRes[item.name] = item.total_value?.value || 0;
        });
        return pRes;
      } catch (e: any) {
        this.logger.warn('Failed to fetch aggregated metrics chunk', {
          metadata: { error: String(e), since: s, until: u },
        });
        return {};
      }
    };

    const uniqueMetrics = [...new Set(metrics)];
    const MAX_DAYS = 30;
    const THIRTY_DAYS_S = MAX_DAYS * 86400;

    if (until - since <= THIRTY_DAYS_S) {
      return await fetchChunk(since, until, uniqueMetrics);
    }

    const finalResults: Record<string, number> = {};
    let currentSince = since;

    const promises: Promise<Record<string, number>>[] = [];

    while (currentSince < until) {
      let currentUntil = currentSince + THIRTY_DAYS_S;
      if (currentUntil > until) {
        currentUntil = until;
      }

      promises.push(fetchChunk(currentSince, currentUntil, uniqueMetrics));
      currentSince = currentUntil;

      if (currentSince >= until) {
        break;
      }
    }

    try {
      const chunks = await Promise.all(promises);

      chunks.forEach((chunk) => {
        Object.entries(chunk).forEach(([key, val]) => {
          finalResults[key] = (finalResults[key] || 0) + val;
        });
      });
      return finalResults;
    } catch (e) {
      this.logger.warn('Failed to fetch aggregated metrics (chunked)', {
        metadata: { error: String(e) },
      });
      return {};
    }
  }

  private async fetchFollowsGrowth(
    userId: string,
    accessToken: string,
    since: number,
    until: number
  ): Promise<number> {
    if (since >= until) {
      return 0;
    }

    try {
      const uniqueMetrics = ['follows_and_unfollows'];
      const THIRTY_DAYS_S = 30 * 86400;

      let currentSince = since;
      const promises: Promise<number>[] = [];

      const fetchChunk = async (s: number, u: number): Promise<number> => {
        try {
          const url = `${this.baseUrl}/${userId}/insights?metric=follows_and_unfollows&metric_type=total_value&period=day&breakdown=follow_type&since=${s}&until=${u}&access_token=${accessToken}`;
          const res = await this.client.executeRequest<{ data: any[] }>(
            url,
            { method: 'GET' },
            { action: `fetchFollowsGrowth:chunk` }
          );

          if (!res.data?.length) {
            return 0;
          }

          let netGrowth = 0;

          for (const item of res.data) {
            if (item.name !== 'follows_and_unfollows') {
              continue;
            }

            const values = item.values || [];
            const chunkSum = values.reduce((acc: number, v: any) => acc + (v.value || 0), 0);
            const dimValues = item.dimension_values || [];
            const isUnfollow =
              dimValues.some((d: string) => d.toLowerCase().includes('unfollow')) ||
              String(item.id || '')
                .toLowerCase()
                .includes('unfollow');

            if (isUnfollow) {
              netGrowth -= chunkSum;
            } else {
              netGrowth += chunkSum;
            }
          }
          return netGrowth;
        } catch (e) {
          this.logger.warn('fetchFollowsGrowth chunk failed', {
            metadata: { error: String(e), s, u },
          });
          return 0;
        }
      };

      while (currentSince < until) {
        let currentUntil = currentSince + THIRTY_DAYS_S;
        if (currentUntil > until) {
          currentUntil = until;
        }
        promises.push(fetchChunk(currentSince, currentUntil));
        currentSince = currentUntil;
      }

      const chunkResults = await Promise.all(promises);
      return chunkResults.reduce((total, chunkVal) => total + chunkVal, 0);
    } catch (e) {
      this.logger.warn('fetchFollowsGrowth failed', { metadata: { error: String(e) } });
      return 0;
    }
  }

  private async fetchFollowerCount(targetId: string, accessToken: string): Promise<number> {
    try {
      const res: any = await this.client.executeRequest(
        `${this.baseUrl}/${targetId}?fields=followers_count&access_token=${accessToken}`,
        { method: 'GET' },
        { action: 'getOverview:followers' }
      );
      return res.followers_count || 0;
    } catch {
      return 0;
    }
  }

  private async resolveTargetId(entityId: string, accessToken: string): Promise<string> {
    return (await this.client.resolveIgUserId(entityId, accessToken)) || entityId;
  }

  private calculatePeriods(options: GetInsightsOptions) {
    const parseDate = (val: Date | string | number | undefined, defaultVal: Date): Date => {
      if (!val) {
        return defaultVal;
      }
      if (val instanceof Date) {
        return val;
      }

      const asNum = Number(val);
      if (!isNaN(asNum)) {
        if (asNum < 100000000000) {
          return new Date(asNum * 1000);
        }
        return new Date(asNum);
      }

      const d = new Date(val);
      return !isNaN(d.getTime()) ? d : defaultVal;
    };

    let since = parseDate(options.since, new Date(Date.now() - 30 * 24 * 3600 * 1000));
    const until = parseDate(options.until, new Date());

    const SAFE_HISTORY_MS = 500 * 24 * 3600 * 1000;
    const minDateMs = Date.now() - SAFE_HISTORY_MS;
    if (since.getTime() < minDateMs) {
      since = new Date(minDateMs);
    }

    if (since.getTime() >= until.getTime()) {
      this.logger.warn('Invalid date range detected (since >= until), defaulting to last 28 days', {
        metadata: { since, until },
      });
      since = new Date(until.getTime() - 28 * 24 * 3600 * 1000);
    }

    let sinceTs = Math.floor(since.getTime() / 1000);
    const untilTs = Math.floor(until.getTime() / 1000);

    if (untilTs - sinceTs < 86400) {
      this.logger.info('Period too short, forcing 24h window', { metadata: { sinceTs, untilTs } });
      sinceTs = untilTs - 86400;
      since = new Date(sinceTs * 1000);
    }

    const duration = untilTs - sinceTs;
    return { since, until, sinceTs, untilTs, duration };
  }
}
