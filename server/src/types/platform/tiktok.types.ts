
export interface TikTokVideo {
  id: string;
  title?: string;
  description?: string;
  create_time: number;
  cover_image_url?: string;
  share_url?: string;
  embed_link?: string;
  embed_html?: string;
  like_count?: number;
  comment_count?: number;
  share_count?: number;
  view_count?: number;
  duration?: number;
  video_description?: string;
}

export interface TikTokUser {
  open_id: string;
  union_id?: string;
  avatar_url?: string;
  display_name?: string;
  follower_count?: number;
  following_count?: number;
}

export interface TikTokInsights {
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
}
