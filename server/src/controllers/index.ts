/**
 * Controllers Index
 * Re-export all controller modules from features/
 */

// Re-export all features
export * from './features';

// Legacy exports at root level (for backward compat with existing routes)
// Legacy exports at root level (for backward compat with existing routes)
export { verifyAuth } from './features/auth/auth.controller';
export { soundsController } from './features/music/sounds.controller';

// Export features individually if needed, or rely on features index
export * from './features/media/media.controller';
export * from './features/posts/facebook.posts.controller';
export * from './features/posts/instagram.posts.controller';
export * from './features/insights/insights.controller';
export * from './features/accounts/accounts.controller';
