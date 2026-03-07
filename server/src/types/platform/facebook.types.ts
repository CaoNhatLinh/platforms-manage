
export interface FacebookPage {
  id: string;
  name: string;
  access_token: string;
  category?: string;
  tasks?: string[];
  fan_count?: number;
  picture?: {
    data: {
      url: string;
    };
  };
  instagram_business_account?: {
    id: string;
    username?: string;
    name?: string;
    profile_picture_url?: string;
    followers_count?: number;
  };
}

export interface FacebookAttachment {
  media?: {
    image?: { src: string };
    source?: string; // Video URL
  };
  type?: string;
  url?: string;
  target?: { url: string };
  subattachments?: {
    data: {
      media?: {
        image?: { src: string };
        source?: string;
      };
      type?: string;
      url?: string;
    }[];
  };
}

export interface FacebookPost {
  id: string;
  message?: string;
  story?: string;
  created_time: string;
  updated_time?: string;
  permalink_url?: string;
  full_picture?: string;
  is_published?: boolean;
  is_hidden?: boolean;
  scheduled_publish_time?: number;
  source?: string; // Direct video URL
  attachments?: {
    data: FacebookAttachment[];
  };
  reactions?: { summary?: { total_count: number } };
  comments?: { summary?: { total_count: number }; data?: unknown[] };
  shares?: { count: number };
  status_type?: string;
  from?: {
    id: string;
    name: string;
    picture?: { data?: { url: string } };
  };
}

export interface FacebookReactions {
  like: number;
  love: number;
  care: number;
  haha: number;
  wow: number;
  sad: number;
  angry: number;
}

export interface FacebookInsights {
  post_impressions?: number;
  post_impressions_unique?: number;
  post_engaged_users?: number;
  post_clicks?: number;
  post_reactions_by_type_total?: Record<string, number>;
}

export interface FacebookVideoInsights {
  total_video_views?: number;
  total_video_views_unique?: number;
  total_video_avg_time_watched?: number;
  total_video_complete_views?: number;
  total_video_10s_views?: number;
}
