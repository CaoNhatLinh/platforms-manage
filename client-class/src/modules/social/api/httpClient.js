import axios from 'axios';

import { auth } from '../../../core/firebase';
import { API_BASE_URL } from '../constants/config';
import { logError, logWarn } from '../utils/logger';

const REQUEST_TIMEOUT_MS = 180000;

const httpClient = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  timeout: REQUEST_TIMEOUT_MS,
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

    if (status === 401) {
      logWarn('httpClient', `Unauthorized request to ${url}. Session may have expired.`);
      if (window.location.pathname !== '/login') {
        window.dispatchEvent(new CustomEvent('auth:session-expired', {
          detail: { url, status },
        }));
      }
    }

    if (status === 429) {
      logWarn('httpClient', `Rate limited on ${url}. Retry after: ${error.response?.headers?.['retry-after'] || 'unknown'}`);
      window.dispatchEvent(new CustomEvent('api:rate-limited', {
        detail: {
          url,
          retryAfter: error.response?.headers?.['retry-after'],
        },
      }));
    }

    if (status >= 500) {
      logError('httpClient', `Server error ${status} on ${url}`, error);
    }

    if (!error.response && error.message === 'Network Error') {
      logError('httpClient', 'Network error — server unreachable');
      window.dispatchEvent(new CustomEvent('api:network-error'));
    }

    return Promise.reject(error);
  }
);

export { httpClient };
export default httpClient;
