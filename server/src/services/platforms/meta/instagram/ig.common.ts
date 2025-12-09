/**
 * Instagram Common Utilities
 * Chứa các utilities dùng chung cho Instagram services
 */

import { META_API_CONFIG } from '../common/meta.api';
const BASE_URL = META_API_CONFIG.BASE_URL;
import { INSTAGRAM_PATTERNS } from '../../../../constants/api.constants';
import axios from 'axios';

/**
 * Delay utility
 */
export const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Wait cho container ready trước khi publish
 */
export const waitForContainer = async (containerId: string, accessToken: string, maxRetries = 40, interval = 3000) => {
    for (let i = 0; i < maxRetries; i++) {
        try {
            const res = await axios.get(`${BASE_URL}/${containerId}`, {
                params: {
                    fields: 'status_code,status',
                    access_token: accessToken
                }
            });
            const status = res.data.status_code;
            if (status === 'FINISHED') {
                return true;
            }
            if (status === 'ERROR') {
                throw new Error(`Container creation failed with status: ${status}`);
            }
            await delay(interval);
        } catch (error) {
            console.error(`[IG Common] Error checking status:`, error);
            await delay(interval);
        }
    }
    throw new Error(`Container ${containerId} did not become ready in time.`);
};

/**
 * Kiểm tra xem ID có phải là IG User ID hay không
 */
export const isLikelyIgUserId = (id: string): boolean => {
    return INSTAGRAM_PATTERNS.isLikelyIgUserId(id);
};

/**
 * Lấy IG User ID từ Page ID (nếu cần)
 */
export const getIgUserIdFromPage = async (pageId: string, accessToken: string, skipPageLookup = false): Promise<string | null> => {
    if (skipPageLookup || isLikelyIgUserId(pageId)) {
        return pageId;
    }

    try {
        const pageRes = await axios.get(`${BASE_URL}/${pageId}`, {
            params: {
                fields: 'instagram_business_account',
                access_token: accessToken
            }
        });
        return pageRes.data.instagram_business_account?.id || null;
    } catch (error: any) {
        console.error(`[IG Common] Failed to get IG User ID from page ${pageId}:`, error.message);
        return null;
    }
};

// Re-export BASE_URL for convenience
export { BASE_URL };
