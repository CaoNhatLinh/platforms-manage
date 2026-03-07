export interface FacebookAPIResponse {
  id: string;
  post_id?: string;
  error?: { message: string; code: number; type: string };
}

export interface FacebookRawPost {
  id?: string; // Posts have 'id', Stories do NOT
  post_id?: string; // Stories use 'post_id' instead
  message?: string;
  story?: string;
  created_time?: string; // Posts use 'created_time'
  creation_time?: number; // Stories use 'creation_time' (Unix timestamp)
  updated_time?: string;
  permalink_url?: string;
  url?: string; // Stories may have 'url'
  is_published?: boolean;
  status?: string; // Stories use 'status' (e.g., 'PUBLISHED')
  is_hidden?: boolean;
  scheduled_publish_time?: number;
  status_type?: string;
  object_id?: string;
  media_type?: string;
  media_id?: string;
  source?: string;
  picture?: string;
  from?: { id: string; name: string; picture?: { data?: { url?: string } } };
  attachments?: { data: any[] };
  shares?: { count: number };
  likes?: { summary: { total_count: number } };
  reactions?: { summary: { total_count: number } };
  comments?: {
    summary: { total_count: number };
    data?: {
      id: string;
      message: string;
      created_time: string;
      from?: { id: string; name: string };
    }[];
  };
  insights?: { data: { name: string; values: { value: number }[] }[] };
  reactions_like?: { summary?: { total_count?: number } };
  reactions_love?: { summary?: { total_count?: number } };
  reactions_haha?: { summary?: { total_count?: number } };
  reactions_wow?: { summary?: { total_count?: number } };
  reactions_sad?: { summary?: { total_count?: number } };
  reactions_angry?: { summary?: { total_count?: number } };
}
