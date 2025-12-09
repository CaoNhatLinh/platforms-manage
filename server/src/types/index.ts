/**
 * Types Index - Main entry point
 * Re-exports all types organized by category
 */

// Common types
export * from './common';

// Entity types
export * from './entities';

// DTOs
export * from './dtos';

// Platform-specific types
export * from './platform';

// Legacy exports for backward compatibility
// TODO: Remove after migration complete
export { ApiResponse, AuthenticatedRequest, PaginatedResponse } from './common';
export { SocialAccount, Post } from './entities';
export { PostDTO, PostEngagementDTO, AccountHealthDTO, UserProfileDTO, UserPreferencesDTO } from './dtos';