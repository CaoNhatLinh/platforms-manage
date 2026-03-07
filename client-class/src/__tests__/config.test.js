/**
 * Tests for API configuration constants  
 */
import { describe, it, expect } from 'vitest';
import { API_BASE_URL, API_ENDPOINTS, ERROR_MESSAGES, SUCCESS_MESSAGES } from '../modules/social/constants/config';

describe('config constants', () => {
  it('should have API_BASE_URL defined', () => {
    expect(API_BASE_URL).toBeDefined();
    expect(typeof API_BASE_URL).toBe('string');
  });

  it('API_BASE_URL should be a valid URL', () => {
    expect(API_BASE_URL).toMatch(/^https?:\/\//);
  });

  it('should have API_ENDPOINTS defined', () => {
    expect(API_ENDPOINTS).toBeDefined();
    expect(API_ENDPOINTS.USER).toBeDefined();
  });

  it('should have ERROR_MESSAGES defined', () => {
    expect(ERROR_MESSAGES).toBeDefined();
    expect(ERROR_MESSAGES.AUTH_FAILED).toBeDefined();
    expect(typeof ERROR_MESSAGES.AUTH_FAILED).toBe('string');
  });

  it('should have SUCCESS_MESSAGES defined', () => {
    expect(SUCCESS_MESSAGES).toBeDefined();
    expect(SUCCESS_MESSAGES.LOGOUT_SUCCESS).toBeDefined();
  });
});
