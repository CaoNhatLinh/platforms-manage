/**
 * Meta Services Entry Point
 * Exports unified interface for Facebook and Instagram services
 */

import { facebookService } from './facebook';
import { instagramService } from './instagram';

// Meta Service Facade
export const metaService = {
    facebook: facebookService,
    instagram: instagramService
};

// Export individual services for granular usage
export * from './facebook';
export * from './instagram';

// Export common
export * from './common/meta.api';
export * from './common/meta.error';
