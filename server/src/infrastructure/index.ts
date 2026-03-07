/**
 * Infrastructure Index
 *
 * Re-exports all infrastructure modules
 */

// Cache
export * from './cache';

// Logging
export { StructuredLogger } from './adapters/logging/StructuredLogger';

// Mappers (removed - not used in codebase)

// Repositories
export { FirebaseSocialAccountRepository as FirebaseAccountRepository } from './repositories/FirebaseSocialAccountRepository';
export { FirebasePostRepository } from './repositories/FirebasePostRepository';

// Platform Adapters
export { FacebookAdapter } from './adapters/platforms/FacebookAdapter';
export { InstagramAdapter } from './adapters/platforms/InstagramAdapter';
export { GoogleAdapter } from './adapters/platforms/GoogleAdapter';
export { TikTokAdapter } from './adapters/platforms/TikTokAdapter';
