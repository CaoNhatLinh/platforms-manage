export interface IgMediaData {
  id: string;
  caption?: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_product_type?: 'FEED' | 'REELS' | 'STORY';
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp: string;
  like_count?: number;
  comments_count?: number;
  children?: { data: IgMediaData[] };
  insights?: {
    data: {
      name: string;
      values: { value: number }[];
    }[];
  };
}

export interface IgInsights {
  reach?: number;
  impressions?: number;
  engagement?: number;
  saved?: number;
  plays?: number;
  shares?: number;
  total_interactions?: number;
}
