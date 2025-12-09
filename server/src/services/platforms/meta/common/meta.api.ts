import axios from 'axios';
import { META_GRAPH_API } from '../../../../constants/api.constants';

export const META_API_CONFIG = {
    BASE_URL: META_GRAPH_API.BASE_URL,
    VIDEO_URL: META_GRAPH_API.VIDEO_URL
};

// Base axios instance for Meta Graph API
export const metaApiClient = axios.create({
    baseURL: META_API_CONFIG.BASE_URL,
    timeout: 30000, // 30s timeout
    headers: {
        'Content-Type': 'application/json'
    }
});
