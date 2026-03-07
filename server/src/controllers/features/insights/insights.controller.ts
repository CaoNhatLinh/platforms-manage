
import { Response } from 'express';

import {
  IInsightsUseCase,
  InsightOptions,
  TopContentOptions,
} from '../../../application/use-cases/insights/InsightsUseCase';
import { AuthenticatedRequest } from '../../../types';
import { MetricType, ContentType } from '../../../types/dtos/metric-chart.dto';
import { createLogger } from '../../../utils/logger';
import { BaseController } from '../../base.controller';
const logger = createLogger('InsightsController');

export class InsightsController extends BaseController {
  private useCase?: IInsightsUseCase;

  setUseCase(useCase: IInsightsUseCase): void {
    this.useCase = useCase;
  }
  private parseDateParam(value: string | undefined): Date | undefined {
    if (!value) {
      return undefined;
    }
    const num = Number(value);
    if (!isNaN(num)) {
      return new Date(num * 1000);
    }
    return new Date(value);
  }
  public getPageInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { accountId } = req.params as { accountId: string };

      const options: InsightOptions = {
        period: (req.query.period as string) || '7d',
        since: this.parseDateParam(req.query.since as string),
        until: this.parseDateParam(req.query.until as string),
        contentType: req.query.contentType as string,
      };

      if (!this.useCase) {
        this.sendSuccess(res, { accountId, metrics: {} });
        return;
      }

      const result = await this.useCase.getPage(userId, accountId, options);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getVideoAnalytics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { analytics: {} });
        return;
      }

      const result = await this.useCase.getVideoAnalytics(userId, req.params.accountId as string);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getAudienceGrowth = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const period = (req.query.period as string) || '7d';

      if (!this.useCase) {
        this.sendSuccess(res, { growth: [] });
        return;
      }

      const result = await this.useCase.getAudienceGrowth(userId, req.params.accountId as string, period);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getPostDistribution = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { distribution: {} });
        return;
      }

      const result = await this.useCase.getPostDistribution(userId, req.params.accountId as string);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getTopContent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const sinceDate = this.parseDateParam(req.query.since as string);
      const untilDate = this.parseDateParam(req.query.until as string);

      const options: TopContentOptions = {
        type: (req.query.type as string) || (req.query.contentType as string),
        period: (req.query.period as string) || '7d',
        limit: parseInt(req.query.limit as string) || 10,
        since: sinceDate ? Math.floor(sinceDate.getTime() / 1000) : undefined,
        until: untilDate ? Math.floor(untilDate.getTime() / 1000) : undefined,
      };

      if (!this.useCase) {
        this.sendSuccess(res, { content: [] });
        return;
      }

      const result = await this.useCase.getTopContent(userId, req.params.accountId as string, options);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getContentStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { stats: {} });
        return;
      }

      const { accountId } = req.params as { accountId: string };
      const options: InsightOptions = {
        period: (req.query.period as string) || '7d',
        since: this.parseDateParam(req.query.since as string),
        until: this.parseDateParam(req.query.until as string),
        contentType: req.query.contentType as string,
      };

      const result = await this.useCase.getContentStats(userId, accountId, options);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getEngagement = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, {});
        return;
      }

      const { accountId } = req.params as { accountId: string };
      const options: InsightOptions = {
        since: this.parseDateParam(req.query.since as string),
        until: this.parseDateParam(req.query.until as string),
        contentType: req.query.contentType as string,
      };

      const result = await this.useCase.getEngagementBreakdown(userId, accountId, options);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getPostInsights = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { metrics: {} });
        return;
      }

      const result = await this.useCase.getPost(userId, req.params.postId as string);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getAccountProfile = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { profile: {} });
        return;
      }

      const result = await this.useCase.getProfile(userId, req.params.accountId as string);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getInstagramAudienceDemographics = async (
    req: AuthenticatedRequest,
    res: Response
  ): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { demographics: {} });
        return;
      }

      const result = await this.useCase.getInstagramAudience(userId, req.params.accountId as string);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getPageOverview = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { overview: {} });
        return;
      }

      const options: InsightOptions = {
        period: (req.query.period as string) || '7d',
        since: this.parseDateParam(req.query.since as string),
        until: this.parseDateParam(req.query.until as string),
      };

      const result = await this.useCase.getOverview(userId, req.params.accountId as string, options);
      const raw = result._raw || {};
      if (raw.metrics) {
        this.sendSuccess(res, {
          overview: {
            platform: result.platform || raw.platform || 'facebook',
            metrics: raw.metrics,
            period: raw.period || {
              since: raw.periodSince,
              until: raw.periodUntil,
              days: raw.periodDays || 30,
              label: `Last ${raw.periodDays || 30} days`,
            },
          },
        });
        return;
      }
      const v1Response = {
        overview: {
          platform: result.platform || 'facebook',
          metrics: {
            views: {
              value: result.views ?? raw.views ?? 0,
              trend: raw.viewsTrend ?? 0,
              breakdowns: raw.breakdowns?.views,
            },
            ...(raw.reach !== undefined
              ? {
                  reach: {
                    value: result.reach ?? raw.reach ?? 0,
                    trend: raw.reachTrend ?? 0,
                    breakdowns: raw.breakdowns?.reach,
                  },
                }
              : {}),
            ...(raw.interactions !== undefined || result.engagement !== undefined
              ? {
                  interactions: {
                    value: result.engagement ?? raw.interactions ?? 0,
                    trend: raw.interactionsTrend ?? 0,
                    breakdowns: raw.breakdowns?.interactions,
                  },
                }
              : {}),
            visits: {
              value: result.profileViews ?? raw.visits ?? 0,
              trend: raw.visitsTrend ?? 0,
            },
            follows: {
              value: result.followers ?? raw.follows ?? 0,
              trend: raw.followsTrend ?? 0,
              breakdowns: raw.breakdowns?.follows,
            },
          },
          period: {
            since: raw.periodSince,
            until: raw.periodUntil,
            days: raw.periodDays || 30,
            label: `Last ${raw.periodDays || 30} days`,
          },
        },
      };

      logger.info('[Controller] getPageOverview response:', {
        metadata: {
          platform: v1Response.overview.platform,
          viewsValue: v1Response.overview.metrics.views.value,
        },
      });

      this.sendSuccess(res, v1Response);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getResultsMetrics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { results: {} });
        return;
      }

      const options: InsightOptions = {
        period: (req.query.period as string) || '7d',
        since: this.parseDateParam(req.query.since as string),
        until: this.parseDateParam(req.query.until as string),
      };

      const result = await this.useCase.getResults(userId, req.params.accountId as string, options);
      const raw = result as any;
      if (raw.metrics) {
        const metrics = { ...raw.metrics };
        if (raw.metricCharts) {
          Object.keys(metrics).forEach((key) => {
            if (raw.metricCharts[key] && !metrics[key].chartData) {
              metrics[key] = {
                ...metrics[key],
                chartData: raw.metricCharts[key],
              };
            }
          });
        }

        this.sendSuccess(res, {
          results: { metrics },
          period: options.period,
        });
        return;
      }
      this.sendSuccess(res, {
        results: { metrics: result },
        period: options.period,
      });
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getContentMetrics = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      if (!this.useCase) {
        this.sendSuccess(res, { content: {} });
        return;
      }

      const result = await this.useCase.getContent(userId, req.params.accountId as string);
      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
  public getMetricChart = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
      const userId = req.user?.uid;
      if (!userId) {
        this.sendUnauthorized(res);
        return;
      }

      const { accountId } = req.params as { accountId: string };
      const metric = req.query.metric as MetricType;

      if (!metric) {
        res.status(400).json({
          success: false,
          error: 'Missing required parameter: metric',
        });
        return;
      }
      const sinceDate = this.parseDateParam(req.query.since as string);
      const untilDate = this.parseDateParam(req.query.until as string);
      const since = sinceDate ? Math.floor(sinceDate.getTime() / 1000) : undefined;
      const until = untilDate ? Math.floor(untilDate.getTime() / 1000) : undefined;
      const contentType = req.query.contentType as ContentType;

      if (!this.useCase) {
        this.sendSuccess(res, { metric, chartData: [], total: 0 });
        return;
      }

      const result = await this.useCase.getMetricChart(userId, accountId, metric, {
        since,
        until,
        contentType,
      });

      this.sendSuccess(res, result);
    } catch (error) {
      this.sendError(res, error);
    }
  };
}

export const insightsController = new InsightsController();
