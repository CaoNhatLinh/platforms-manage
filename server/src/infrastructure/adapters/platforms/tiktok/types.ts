export interface TikTokVideo {
  id: string;
  title?: string;
  video_description?: string;
  duration?: number;
  cover_image_url?: string;
  share_url?: string;
  create_time?: number;
  like_count?: number;
  view_count?: number;
  comment_count?: number;
  share_count?: number;
  embed_link?: string;
}

export function isValidTikTokVideo(data: unknown): data is TikTokVideo {
  return (
    typeof data === 'object' &&
    data !== null &&
    'id' in data &&
    typeof (data as any).id === 'string'
  );
}

export interface TikTokAPIResponse<T> {
  data: T;
  error: {
    code: string;
    message: string;
    log_id: string;
  };
}
