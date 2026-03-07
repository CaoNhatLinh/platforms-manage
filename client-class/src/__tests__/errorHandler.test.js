/**
 * Tests for shared utility functions
 */
import { describe, it, expect } from 'vitest';
import { formatErrorMessage, handleError } from '../modules/social/utils/errorHandler';

describe('errorHandler', () => {
  describe('formatErrorMessage', () => {
    it('returns default message for unknown errors', () => {
      const result = formatErrorMessage({});
      expect(result).toBe('An unexpected error occurred');
    });

    it('returns custom default message when provided', () => {
      const result = formatErrorMessage({}, { defaultMessage: 'Custom error' });
      expect(result).toBe('Custom error');
    });

    it('returns session expired message for 401 errors', () => {
      const error = { response: { status: 401 } };
      const result = formatErrorMessage(error);
      expect(result).toContain('session');
    });

    it('returns session expired message for 403 errors', () => {
      const error = { response: { status: 403 } };
      const result = formatErrorMessage(error);
      expect(result).toContain('session');
    });

    it('returns server error message for 500+ errors', () => {
      const error = { response: { status: 500 } };
      const result = formatErrorMessage(error);
      expect(result).toContain('Server error');
    });

    it('returns API response message if available', () => {
      const error = { response: { data: { message: 'Custom API message' } } };
      const result = formatErrorMessage(error);
      expect(result).toBe('Custom API message');
    });

    it('returns error message if no response data', () => {
      const error = { message: 'Something failed' };
      const result = formatErrorMessage(error);
      expect(result).toBe('Something failed');
    });
  });

  describe('handleError', () => {
    it('returns error info object', () => {
      const error = new Error('test error');
      const result = handleError(error, {}, { showNotification: false });
      expect(result).toHaveProperty('message');
      expect(result).toHaveProperty('type', 'error');
      expect(result).toHaveProperty('error');
    });
  });
});
