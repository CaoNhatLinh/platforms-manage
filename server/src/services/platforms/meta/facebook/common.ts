/**
 * Facebook Common - Re-exports from Meta Common
 * This file maintains backwards compatibility while using shared Meta error handling
 */

import { META_API_CONFIG } from '../common/meta.api';
import {
    META_ERROR_CODES,
    detectMetaErrorType,
    handleMetaError
} from '../common/meta.error';

// Re-export BASE_URL for backwards compatibility
export const BASE_URL = META_API_CONFIG.BASE_URL;

// Re-export error codes with FB naming for backwards compatibility
export const FB_ERROR_CODES = META_ERROR_CODES;

// Alias functions for backwards compatibility
export const detectFacebookErrorType = detectMetaErrorType;
export const handleFacebookError = handleMetaError;
