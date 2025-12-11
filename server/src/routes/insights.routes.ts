import { Router } from 'express';
import { insightsController } from '../controllers/features/insights/insights.controller';
import { verifyToken } from '../middlewares/auth.middleware';

const router = Router();

// All routes require authentication
router.use(verifyToken);

/**
 * Page Insights Routes
 */

// GET /api/insights/page/:accountId - Get page insights
router.get('/page/:accountId', insightsController.getPageInsights);

// GET /api/insights/page/:accountId/overview - Get full page overview with insights
router.get('/page/:accountId/overview', insightsController.getPageOverview);

// GET /api/insights/page/:accountId/video-analytics - Get video analytics
router.get('/page/:accountId/video-analytics', insightsController.getVideoAnalytics);

// GET /api/insights/page/:accountId/audience-growth - Get audience growth data
router.get('/page/:accountId/audience-growth', insightsController.getAudienceGrowth);

// GET /api/insights/page/:accountId/post-distribution - Get posts by type for pie chart
router.get('/page/:accountId/post-distribution', insightsController.getPostDistribution);

/**
 * Post Insights Routes
 */

// GET /api/insights/post/:postId - Get extended insights for a post
router.get('/post/:postId', insightsController.getPostInsights);

/**
 * Instagram-specific Routes
 */

// GET /api/insights/instagram/:accountId/audience - Get Instagram audience demographics
router.get('/instagram/:accountId/audience', insightsController.getInstagramAudienceDemographics);

export default router;


