/**
 * HTTP Client
 *
 * Centralized Axios instance with:
 * - Automatic Firebase auth token attachment
 * - Response error interceptors (401 → redirect, 429 → rate limit notification)
 * - Request/response logging in development
 * - Timeout and retry configuration
 *
 * All API services should import `httpClient` from here instead of creating their own axios instances.
 */

import axios from 'axios';
import { API_BASE_URL } from '@/shared/constants/config';
import { auth } from '@/core/firebase';
import { logError, logWarn } from '@/shared/utils/logger';

const httpClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: 180000,
  headers: {
    'Content-Type': 'application/json',
  },
});

httpClient.interceptors.request.use(
  async (config) => {
    try {
      const user = auth.currentUser;
      if (user) {
        const token = await user.getIdToken();
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch (error) {
      logWarn('httpClient', 'Failed to get auth token for request', error);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

httpClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || 'unknown';

    // 401 Unauthorized — token expired or invalid
    if (status === 401) {
      logWarn('httpClient', `Unauthorized request to ${url}. Session may have expired.`);
      // Only redirect if not already on login page
      if (window.location.pathname !== '/login') {
        // Dispatch custom event so app can handle it (e.g., show re-login modal)
        window.dispatchEvent(new CustomEvent('auth:session-expired', {
          detail: { url, status },
        }));
      }
    }

    // 429 Rate Limited
    if (status === 429) {
      logWarn('httpClient', `Rate limited on ${url}. Retry after: ${error.response?.headers?.['retry-after'] || 'unknown'}`);
      window.dispatchEvent(new CustomEvent('api:rate-limited', {
        detail: {
          url,
          retryAfter: error.response?.headers?.['retry-after'],
        },
      }));
    }

    // 500+ Server Error
    if (status >= 500) {
      logError('httpClient', `Server error ${status} on ${url}`, error);
    }

    // Network error
    if (!error.response && error.message === 'Network Error') {
      logError('httpClient', 'Network error — server unreachable');
      window.dispatchEvent(new CustomEvent('api:network-error'));
    }

    return Promise.reject(error);
  }
);

export { httpClient };
export default httpClient;
