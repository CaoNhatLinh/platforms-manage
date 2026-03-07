import { accountsApi } from './accountsApi';
import { aiApi } from './aiApi';
import { approvalApi } from './approvalApi';
import { authApi } from './authApi';
import { bulkApi } from './bulkApi';
import { calendarApi } from './calendarApi';
import { contentApi } from './contentApi';
import { insightsApi } from './insightsApi';
import { postsApi } from './postsApi';

export const API = {
    ...postsApi,
    ...bulkApi,
    ...accountsApi,
    ...calendarApi,
    ...authApi,
    ...insightsApi,
    ...aiApi,
    ...approvalApi,
    ...contentApi,
};
