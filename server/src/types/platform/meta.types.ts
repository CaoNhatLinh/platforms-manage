/**
 * Meta Platform Types (shared between Facebook & Instagram)
 */

export const META_API_VERSION = 'v21.0';
export const META_BASE_URL = `https://graph.facebook.com/${META_API_VERSION}`;

export interface MetaApiError {
    message: string;
    type: string;
    code: number;
    error_subcode?: number;
    fbtrace_id?: string;
}

export interface MetaApiResponse<T = any> {
    data?: T;
    error?: MetaApiError;
    paging?: {
        cursors?: {
            before: string;
            after: string;
        };
        next?: string;
        previous?: string;
    };
}

export interface MetaMediaContainer {
    id: string;
    status?: string;
    status_code?: 'IN_PROGRESS' | 'FINISHED' | 'ERROR';
}
