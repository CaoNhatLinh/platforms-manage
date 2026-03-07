interface FacebookAttachment {
  type?: string;
  media_type?: string;
  url?: string;
  media?: {
    image?: {
      src?: string;
      height?: number;
      width?: number;
    };
    source?: string;
  };
  subattachments?: {
    data?: FacebookAttachment[];
  };
}

interface FacebookBatchResponse {
  [postId: string]: {
    insights?: FacebookInsightsResponse;
    likes?: { summary?: { total_count?: number } };
    comments?: { summary?: { total_count?: number } };
    shares?: { count?: number };
  };
}

interface FacebookDemographicsResponse {
  data: {
    name: string;
    values: {
      value: Record<string, number>;
      end_time: string;
    }[];
  }[];
}

interface FacebookInsightMetric {
  name: string;
  period: 'day' | 'week' | 'days_28' | 'lifetime';
  values: FacebookInsightsValue[];
  title?: string;
  description?: string;
  id?: string;
}

interface FacebookInsightsResponse {
  data: FacebookInsightMetric[];
  paging?: {
    previous?: string;
    next?: string;
  };
}

interface FacebookInsightsValue {
  value: number;
  end_time?: string;
}

interface FacebookPageInfo {
  id: string;
  name: string;
  username?: string;
  followers_count?: number;
  fan_count?: number;
  category?: string;
  about?: string;
  picture?: {
    data?: {
      url?: string;
    };
  };
}

interface FacebookPageMetrics {
  totals: Record<string, number>;
  trends: Record<string, number>;
  dailyValues: Record<string, { date: string; value: number }[]>;
}

interface FacebookPostWithMetrics {
  id: string;
  message?: string;
  created_time: string;
  updated_time?: string;
  permalink_url?: string;
  full_picture?: string;
  status_type?: string;
  likes?: number;
  comments?: number;
  shares?: number;
  views?: number;
  reach?: number;
  clicks?: number;
  mediaType?: 'image' | 'video' | 'text' | 'link' | 'reel';
  attachments?: FacebookAttachment[];
}

export {
  FacebookAttachment,
  FacebookBatchResponse,
  FacebookDemographicsResponse,
  FacebookInsightMetric,
  FacebookInsightsResponse,
  FacebookInsightsValue,
  FacebookPageInfo,
  FacebookPageMetrics,
  FacebookPostWithMetrics,
};
