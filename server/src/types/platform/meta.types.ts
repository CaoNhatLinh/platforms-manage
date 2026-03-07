
import { META_GRAPH_API, API_VERSIONS } from '@constants';

export const META_API_VERSION = API_VERSIONS.META;
export const META_BASE_URL = META_GRAPH_API.BASE_URL;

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
