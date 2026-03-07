import 'module-alias/register';
import { createServer } from 'http';

import app from './app';
import { config } from './config/app.config';
import { StructuredLogger } from './infrastructure/adapters/logging/StructuredLogger';
import { SocketIOAdapter } from './infrastructure/adapters/platforms/SocketIOAdapter';
import { initializeDependencies, container } from './infrastructure/di/container';

const PORT = config.port;
const BASE_URL = `http://localhost:${PORT}`;
const GRACEFUL_SHUTDOWN_TIMEOUT_MS = 15000;

initializeDependencies();

const logger = new StructuredLogger();
const server = createServer(app);
const socketAdapter = container.socketPort as SocketIOAdapter;
const allowedOrigins = [
  'http://localhost:5173',
  'https://localhost:5173',
  'http://localhost:5174',
  'https://localhost:5174',
  config.clientUrl,
].filter((origin): origin is string => origin !== '');

socketAdapter.initialize(server, allowedOrigins);

server.listen(PORT, () => {
  logger.info('Server started with Socket.io', {
    requestId: 'startup',
    businessId: 'system',
    platform: 'server',
    action: 'startup',
    metadata: { url: BASE_URL, port: PORT, env: config.env, version: config.version },
  });
});

let isShuttingDown = false;

async function gracefulShutdown(signal: string): Promise<void> {
  if (isShuttingDown) return;
  isShuttingDown = true;

  logger.info(`Received ${signal}. Starting graceful shutdown...`, {
    requestId: 'shutdown',
    businessId: 'system',
    platform: 'server',
    action: 'shutdown',
    metadata: { signal },
  });

  server.close(() => {
    logger.info('HTTP server closed', {
      requestId: 'shutdown',
      businessId: 'system',
      platform: 'server',
      action: 'shutdown-complete',
      metadata: {},
    });
  });

  // Force shutdown after timeout
  const forceShutdownTimer = setTimeout(() => {
    logger.error('Graceful shutdown timed out. Forcing exit.', {
      requestId: 'shutdown',
      businessId: 'system',
      platform: 'server',
      action: 'force-shutdown',
    });
    process.exit(1);
  }, GRACEFUL_SHUTDOWN_TIMEOUT_MS);

  // Don't keep process alive just for the timer
  forceShutdownTimer.unref();

  try {
    // Close Socket.io connections
    if (socketAdapter) {
      const io = (socketAdapter as any).io;
      if (io && typeof io.close === 'function') {
        await new Promise<void>((resolve) => io.close(() => resolve()));
      }
    }

    logger.info('Graceful shutdown completed', {
      requestId: 'shutdown',
      businessId: 'system',
      platform: 'server',
      action: 'shutdown-success',
      metadata: {},
    });

    process.exit(0);
  } catch (error) {
    logger.error('Error during graceful shutdown', {
      requestId: 'shutdown',
      businessId: 'system',
      platform: 'server',
      action: 'shutdown-error',
    }, error instanceof Error ? error : new Error(String(error)));

    process.exit(1);
  }
}

process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

process.on('uncaughtException', (error) => {
  logger.error('Uncaught Exception', {
    requestId: 'uncaught',
    businessId: 'system',
    platform: 'server',
    action: 'uncaught-exception',
  }, error);

  if (config.env === 'production') {
    gracefulShutdown('uncaughtException');
  }
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection', {
    requestId: 'unhandled',
    businessId: 'system',
    platform: 'server',
    action: 'unhandled-rejection',
  }, reason instanceof Error ? reason : new Error(String(reason)));
});
