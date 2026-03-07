
export interface RawStoryData {
  id: string;
  media_type?: 'VIDEO' | 'video' | 'IMAGE' | 'image';
  timestamp?: string;
  permalink?: string;
  source?: string; // Video/photo URL from FB
  url?: string; // Story page URL
  post_id?: string;
  status?: string;
  creation_time?: string;
  media_id?: string;
  media_url?: string;
  thumbnail_url?: string;
  target?: {
    file?: {
      url: string;
    };
  };
}

export interface StoryInsights {
  reach?: number;
  impressions?: number;
  exits?: number;
  replies?: number;
}
