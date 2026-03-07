import { initializeDependencies } from './infrastructure/di/container';
initializeDependencies();

import compression from 'compression';
import cors from 'cors';
import express from 'express';
import path from 'path';

import { config } from './config/app.config';
import { correlationIdMiddleware } from './middlewares/correlationId.middleware';
import { errorHandler } from './middlewares/error.middleware';
import { apiLimiter, authLimiter, insightsLimiter } from './middlewares/rateLimit.middleware';
import { helmetMiddleware, hppMiddleware, inputSanitizer } from './middlewares/security.middleware';
import aiRoutes from './routes/ai.routes';
import authRoutes from './routes/auth.routes';
import bulkRoutes from './routes/bulk.routes';
import calendarRoutes from './routes/calendar.routes';
import captionTemplatesRoutes from './routes/captionTemplates.routes';
import placeholderPresetsRoutes from './routes/placeholderPresets.routes';
import approvalRoutes from './routes/approval.routes';
import hashtagsRoutes from './routes/hashtags.routes';
import insightsRoutes from './routes/insights.routes';
import mediaLibraryRoutes from './routes/mediaLibrary.routes';
import notificationsRoutes from './routes/notifications.routes';
import postsRoutes from './routes/posts.routes';
import scheduleGroupsRoutes from './routes/scheduleGroups.routes';
import accountGroupsRoutes from './routes/accountGroups.routes';
import socialAccountsRoutes from './routes/socialAccounts.routes';
import userRoutes from './routes/user.routes';
import { getAllCircuitStats } from './utils/circuitBreaker.utils';
import { getPendingRequestCount } from './utils/requestCache';

// HTTP Status constants
const HTTP_STATUS_OK = 200;
const HTTP_STATUS_SERVICE_UNAVAILABLE = 503;

const app = express();

if (config.env === 'production') {
  app.set('trust proxy', 1);
}

app.use(helmetMiddleware);
app.use(hppMiddleware);
const allowedOrigins = [
  'http://localhost:5173',
  'https://localhost:5173',
  'http://localhost:5174',
  'https://localhost:5174',
  config.clientUrl,
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      if (origin === undefined || origin === null) {
        return callback(null, true);
      }
      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'x-correlation-id', 'x-request-id', 'x-fb-access-token'],
    exposedHeaders: ['x-correlation-id', 'RateLimit-Limit', 'RateLimit-Remaining', 'RateLimit-Reset'],
    maxAge: 86400, // 24h preflight cache
  })
);

app.use(
  compression({
    filter: (req, res) => {
      if (req.headers['x-no-compression'] && req.headers['x-no-compression'] !== 'false') {
        return false;
      }
      return compression.filter(req, res);
    },
    level: 6,
  })
);

app.use(correlationIdMiddleware);

app.use('/api/', apiLimiter);
app.use('/api/auth/', authLimiter);
app.use('/api/insights/', insightsLimiter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use(inputSanitizer);

app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')));

const v1Router = express.Router();

v1Router.use('/auth', authRoutes);
v1Router.use('/accounts', socialAccountsRoutes);
v1Router.use('/posts', postsRoutes);
v1Router.use('/user', userRoutes);
v1Router.use('/ai', aiRoutes);
v1Router.use('/insights', insightsRoutes);
v1Router.use('/calendar', calendarRoutes);
v1Router.use('/bulk', bulkRoutes);
v1Router.use('/notifications', notificationsRoutes);
v1Router.use('/hashtags', hashtagsRoutes);
v1Router.use('/schedule-groups', scheduleGroupsRoutes);
v1Router.use('/account-groups', accountGroupsRoutes);
v1Router.use('/media-library', mediaLibraryRoutes);
v1Router.use('/caption-templates', captionTemplatesRoutes);
v1Router.use('/placeholder-presets', placeholderPresetsRoutes);
v1Router.use('/approval', approvalRoutes);

app.use('/api/v1', v1Router);
app.use('/api', v1Router);

app.get('/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    message: 'API Server is running',
    version: config.version || '1.0.0',
    environment: config.env,
    timestamp: new Date().toISOString(),
  });
});

app.get('/health/ready', (_req, res) => {
  // Readiness: check if all dependencies are available
  const circuitStats = getAllCircuitStats();
  const hasOpenCircuits = Object.values(circuitStats).some(
    (stat) => stat.state === ('OPEN' as any)
  );

  if (hasOpenCircuits) {
    res.status(HTTP_STATUS_SERVICE_UNAVAILABLE).json({
      success: false,
      status: 'not-ready',
      message: 'Some dependency circuits are open',
      timestamp: new Date().toISOString(),
    });
    return;
  }

  res.json({
    success: true,
    status: 'ready',
    timestamp: new Date().toISOString(),
  });
});

app.get('/health/system', (_req, res) => {
  const circuitStats = getAllCircuitStats();
  const hasOpenCircuits = Object.values(circuitStats).some(
    (stat) => stat.state === ('OPEN' as any)
  );
  const pendingRequests = getPendingRequestCount();

  res.status(hasOpenCircuits ? HTTP_STATUS_SERVICE_UNAVAILABLE : HTTP_STATUS_OK).json({
    success: !hasOpenCircuits,
    status: hasOpenCircuits ? 'degraded' : 'healthy',
    message: hasOpenCircuits ? 'Some circuits are open' : 'System healthy',
    uptime: process.uptime(),
    memory: {
      rss: Math.round(process.memoryUsage().rss / 1024 / 1024),
      heapUsed: Math.round(process.memoryUsage().heapUsed / 1024 / 1024),
      heapTotal: Math.round(process.memoryUsage().heapTotal / 1024 / 1024),
    },
    circuits: {
      stats: circuitStats,
      hasOpenCircuits,
    },
    cache: {
      pendingRequests,
    },
    timestamp: new Date().toISOString(),
  });
});

// ─── Error Handler (must be last) ───
app.use(errorHandler);

export default app;
