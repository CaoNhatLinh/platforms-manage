import { Router } from 'express';

import { insightsController } from '../controllers/features/insights/insights.controller';
import { verifyToken } from '../middlewares/auth.middleware';
import { requireAuth } from '../middlewares/requireAuth.middleware';

const router = Router();
router.use(verifyToken);
router.use(requireAuth);
router.get('/page/:accountId', insightsController.getPageInsights);
router.get('/page/:accountId/video-analytics', insightsController.getVideoAnalytics);
router.get('/page/:accountId/audience-growth', insightsController.getAudienceGrowth);
router.get('/page/:accountId/post-distribution', insightsController.getPostDistribution);
router.get('/page/:accountId/top-content', insightsController.getTopContent);
router.get('/page/:accountId/content-stats', insightsController.getContentStats);
router.get('/post/:postId', insightsController.getPostInsights);
router.get('/:accountId/profile', insightsController.getAccountProfile);
router.get('/instagram/:accountId/audience', insightsController.getInstagramAudienceDemographics);
router.get('/:accountId/overview', insightsController.getPageOverview);
router.get('/:accountId/results', insightsController.getResultsMetrics);
router.get('/:accountId/content', insightsController.getContentMetrics);
router.get('/:accountId/engagement', insightsController.getEngagement);
router.get('/:accountId/metric-chart', insightsController.getMetricChart);

export default router;
