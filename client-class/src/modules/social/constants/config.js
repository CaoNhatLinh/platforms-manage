export const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const CLIENT_BASE_URL = import.meta.env.VITE_CLIENT_BASE_URL || 'http://localhost:5173';

import { API } from '../api';

export const API_ENDPOINTS = {
    USER: `${API_BASE_URL}${API.USER}`,
    LOGOUT: `${API_BASE_URL}${API.LOGOUT}`,
};

export const ROUTES = {
    DASHBOARD: `${CLIENT_BASE_URL}/dashboard`,
    LOGIN: `${CLIENT_BASE_URL}/login`,
};

export const ERROR_MESSAGES = {
    AUTH_FAILED: 'Authentication failed. Please try again.',
    LOGOUT_FAILED: 'Logout failed. Please try again.',
};

export const SUCCESS_MESSAGES = {
    LOGOUT_SUCCESS: 'Successfully logged out.',
};
