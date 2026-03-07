/**
 * Tests for HTTP Client
 */
import { describe, it, expect, beforeEach, vi } from 'vitest';

// Mock firebase before importing httpClient
vi.mock('../core/firebase', () => ({
  auth: {
    currentUser: null,
  },
}));

describe('httpClient', () => {
  let httpClient;

  beforeEach(async () => {
    vi.resetModules();
    const module = await import('../modules/social/api/httpClient');
    httpClient = module.httpClient;
  });

  it('should be an axios instance', () => {
    expect(httpClient).toBeDefined();
    expect(httpClient.defaults).toBeDefined();
  });

  it('should have correct base URL', () => {
    expect(httpClient.defaults.baseURL).toBeDefined();
  });

  it('should have JSON content type', () => {
    expect(httpClient.defaults.headers['Content-Type']).toBe('application/json');
  });

  it('should have credentials enabled', () => {
    expect(httpClient.defaults.withCredentials).toBe(true);
  });

  it('should have timeout configured', () => {
    expect(httpClient.defaults.timeout).toBeGreaterThan(0);
  });

  it('should have request interceptors', () => {
    expect(httpClient.interceptors.request.handlers.length).toBeGreaterThan(0);
  });

  it('should have response interceptors', () => {
    expect(httpClient.interceptors.response.handlers.length).toBeGreaterThan(0);
  });
});
